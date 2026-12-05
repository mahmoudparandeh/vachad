import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';

export const ACCESS_TOKEN_TYPE = 'access';

export interface AccessTokenPayload {
  sub: string;
  sid?: string;
  type: typeof ACCESS_TOKEN_TYPE;
  exp?: number;
}

/**
 * The production environment rejects empty/weak secrets during bootstrap, so
 * this fallback can only be reached in development and tests.
 */
export function resolveAccessSecret(configService: ConfigService): string {
  const secret = configService.get<string>('jwt.accessSecret');
  if (secret && secret.trim().length > 0) {
    return secret;
  }
  throw new Error('JWT_ACCESS_SECRET is required');
}

/**
 * Validates the bearer token and reloads the user from the database on every
 * request. This is what makes deletion and deactivation take effect
 * immediately, without waiting for the access token to expire.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: resolveAccessSecret(configService),
      algorithms: ['HS256'],
    });
  }

  async validate(payload: AccessTokenPayload): Promise<AuthenticatedUser> {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (
      !payload ||
      payload.type !== ACCESS_TOKEN_TYPE ||
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string' ||
      !uuid.test(payload.sub) ||
      !uuid.test(payload.sid) ||
      !Number.isSafeInteger(payload.exp) ||
      (payload.exp ?? 0) <= Date.now() / 1000
    ) {
      throw this.unauthorized(MESSAGES.TOKEN_INVALID);
    }

    // The extended client filters soft-deleted users, so a deleted account is
    // indistinguishable from a missing one (both 401).
    const user = await this.prisma.client.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        roleId: true,
        status: true,
        role: { select: { slug: true, deletedAt: true } },
      },
    });

    if (!user) {
      throw this.unauthorized(MESSAGES.TOKEN_INVALID);
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw this.unauthorized(MESSAGES.ACCOUNT_INACTIVE);
    }
    if (!user.role || user.role.deletedAt !== null) {
      throw this.unauthorized(MESSAGES.TOKEN_INVALID);
    }

    const session = await this.prisma.client.session.findFirst({
      where: { id: payload.sid, userId: user.id, revokedAt: null },
      select: { id: true },
    });
    if (!session) throw this.unauthorized(MESSAGES.TOKEN_INVALID);

    return {
      id: user.id,
      roleId: user.roleId,
      roleSlug: user.role.slug,
      status: user.status,
      sessionId: session.id,
    };
  }

  private unauthorized(message: string): UnauthorizedException {
    return new UnauthorizedException({
      code: ERROR_CODES.UNAUTHORIZED,
      message,
    });
  }
}
