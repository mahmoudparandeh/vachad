import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import type { AccountPrincipal } from '@common/interfaces/authenticated-user.interface';
import { PrismaService } from '@/prisma/prisma.service';
import { loadAccount, ownerWhere, type AccountType } from './account-context';
import { legacyTokenAllowed } from './legacy-compatibility';
import type { AuthConfig, JwtConfig } from '@config/configuration';
import { lifetimeSeconds, UUID } from './token.service';
import { assignedRole, roleSelectionRequired } from './role-context';
export const ACCESS_TOKEN_TYPE = 'access';
export interface AccessTokenPayload {
  sub: string;
  sid?: string;
  type: typeof ACCESS_TOKEN_TYPE;
  exp?: number;
  iat?: number;
  accountType?: AccountType;
  personId?: string;
  activeRoleId?: string;
  roleContext?: number;
}
export function resolveAccessSecret(configService: ConfigService): string {
  const secret = configService.get<string>('jwt.accessSecret');
  if (secret?.trim()) return secret;
  throw new Error('JWT_ACCESS_SECRET is required');
}
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: resolveAccessSecret(config),
      algorithms: ['HS256'],
    });
  }
  async validate(payload: AccessTokenPayload): Promise<AccountPrincipal> {
    const reject = () =>
      new UnauthorizedException({
        code: ERROR_CODES.UNAUTHORIZED,
        message: MESSAGES.TOKEN_INVALID,
      });
    if (
      !payload ||
      payload.type !== ACCESS_TOKEN_TYPE ||
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string' ||
      !UUID.test(payload.sub) ||
      !UUID.test(payload.sid) ||
      !Number.isSafeInteger(payload.exp) ||
      (payload.exp ?? 0) <= Date.now() / 1000
    )
      throw reject();
    const legacy = payload.accountType === undefined && payload.personId === undefined;
    if (legacy) {
      if (
        !legacyTokenAllowed(
          payload,
          this.config.getOrThrow<AuthConfig>('auth'),
          lifetimeSeconds(this.config.getOrThrow<JwtConfig>('jwt').accessExpiresIn),
        )
      )
        throw reject();
    } else if (
      !['ADMIN', 'WEBSITE'].includes(payload.accountType ?? '') ||
      typeof payload.personId !== 'string' ||
      !UUID.test(payload.personId)
    )
      throw reject();
    const type = legacy ? 'ADMIN' : (payload.accountType as AccountType);
    const account = await loadAccount(this.prisma.base, type, payload.sub);
    if (!account || (!legacy && account.personId !== payload.personId)) throw reject();
    const session = await this.prisma.client.session.findFirst({
      where: { id: payload.sid, ...ownerWhere(type, account.id), revokedAt: null },
      select: { id: true, createdAt: true, updatedAt: true, activeRoleId: true },
    });
    if (
      !session ||
      (legacy &&
        session.createdAt.getTime() >
          Date.parse(this.config.getOrThrow<AuthConfig>('auth').legacyCutoff ?? ''))
    )
      throw reject();
    const principal = {
      id: account.id,
      personId: account.personId,
      status: 'ACTIVE' as const,
      sessionId: session.id,
    };
    if (type === 'WEBSITE') {
      if (
        session.activeRoleId ||
        payload.activeRoleId !== undefined ||
        payload.roleContext !== undefined
      )
        throw reject();
      return { ...principal, accountType: 'WEBSITE' };
    }
    if (
      !payload.activeRoleId ||
      !UUID.test(payload.activeRoleId) ||
      session.activeRoleId !== payload.activeRoleId ||
      !Number.isSafeInteger(payload.roleContext) ||
      payload.roleContext !== session.updatedAt.getTime()
    )
      throw roleSelectionRequired();
    const assignment = await assignedRole(this.prisma.base, account.id, session.activeRoleId);
    if (!assignment) throw roleSelectionRequired();
    return {
      ...principal,
      accountType: 'ADMIN',
      roleId: assignment.role.id,
      roleSlug: assignment.role.slug,
      roleContext: payload.roleContext,
    };
  }
}
