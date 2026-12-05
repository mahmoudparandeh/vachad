import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { IS_PUBLIC_KEY } from '@common/decorators/public.decorator';
import { ACCOUNT_CONTEXT_KEY, type AccountType } from '@modules/auth/account-context';

/**
 * Global authentication guard. Routes marked `@Public()` skip it; everything
 * else requires a valid, non-expired access token whose user still exists, is
 * ACTIVE and is not soft-deleted (checked by JwtStrategy).
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') implements CanActivate {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  override canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    return super.canActivate(context);
  }

  override handleRequest<TUser = Express.User>(
    err: unknown,
    user: TUser | false,
    _info: unknown,
    _context: ExecutionContext,
    _status?: unknown,
  ): TUser {
    if (err instanceof Error) {
      throw err;
    }
    if (!user) {
      throw new UnauthorizedException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: MESSAGES.TOKEN_INVALID,
      });
    }

    const expected =
      this.reflector.getAllAndOverride<AccountType>(ACCOUNT_CONTEXT_KEY, [
        _context.getHandler(),
        _context.getClass(),
      ]) ?? 'ADMIN';
    if (typeof user !== 'object' || !('accountType' in user) || user.accountType !== expected)
      throw new UnauthorizedException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: MESSAGES.TOKEN_INVALID,
      });
    return user;
  }
}
