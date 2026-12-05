import { createParamDecorator, UnauthorizedException, type ExecutionContext } from '@nestjs/common';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import type { RequestWithUser } from '@common/interfaces/request-with-user.interface';

/**
 * Injects the authenticated user. Only safe on routes protected by
 * JwtAuthGuard; the guard order guarantees the value is present.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    if (!request.user) {
      throw new UnauthorizedException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: MESSAGES.TOKEN_INVALID,
      });
    }
    return request.user;
  },
);
