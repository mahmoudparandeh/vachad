import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import {
  AUTHENTICATED_ONLY_KEY,
  PERMISSIONS_KEY,
} from '@common/decorators/require-permissions.decorator';
import { IS_PUBLIC_KEY } from '@common/decorators/public.decorator';
import type { PermissionSlug } from '@common/constants/rbac.constants';
import type { RequestWithUser } from '@common/interfaces/request-with-user.interface';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';

/**
 * Global authorization guard.
 *
 * Behaviour:
 *   - `@Public()` routes are allowed;
 *   - `@AuthenticatedOnly()` routes require a user but delegate resource-level
 *     authorization to the handler;
 *   - `@RequirePermissions(...)` routes require every listed permission,
 *     resolved from the database on this request;
 *   - anything else is denied (deny by default);
 *   - Every role, including SUPER_ADMIN, requires active database grants.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionResolver: PermissionResolver,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];

    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: MESSAGES.TOKEN_INVALID,
      });
    }

    if (this.reflector.getAllAndOverride<boolean>(AUTHENTICATED_ONLY_KEY, targets)) {
      return true;
    }

    const required = this.reflector.getAllAndOverride<PermissionSlug[]>(PERMISSIONS_KEY, targets);

    if (!required || required.length === 0) {
      throw this.denied();
    }
    if (user.accountType !== 'ADMIN') throw this.denied();

    const granted = await this.permissionResolver.getPermissionSlugs(user.roleId);
    if (required.every((permission) => granted.has(permission))) {
      return true;
    }

    throw this.denied();
  }

  private denied(): ForbiddenException {
    return new ForbiddenException({
      code: ERROR_CODES.FORBIDDEN,
      message: MESSAGES.PERMISSION_DENIED,
    });
  }
}
