import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { AuthConfig, JwtConfig } from '@config/configuration';
import type { AuthTransaction } from './auth-transaction';
import { unauthorized } from './auth-transaction';
import { hashToken } from './challenge.service';
import { PrismaService } from '@/prisma/prisma.service';
import {
  lockAccount,
  ownerWhere,
  requireAccount,
  type Account,
  type AccountType,
} from './account-context';
import { legacyTokenAllowed, legacyCutoff } from './legacy-compatibility';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}
export function lifetimeSeconds(value: string): number {
  const match = /^([1-9]\d{0,5})([smhd])$/.exec(value);
  if (!match) throw new Error('Invalid token lifetime');
  return Number(match[1]) * { s: 1, m: 60, h: 3600, d: 86400 }[match[2] as 's' | 'm' | 'h' | 'd'];
}
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class TokenService {
  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}
  async refresh(rawToken: string, type: AccountType = 'ADMIN'): Promise<TokenPair> {
    let payload: {
      sub: string;
      sid: string;
      jti: string;
      type: string;
      personId?: string;
      accountType?: AccountType;
      exp?: number;
      iat?: number;
    };
    const settings = this.config.getOrThrow<JwtConfig>('jwt');
    const auth = this.config.getOrThrow<AuthConfig>('auth');
    try {
      payload = await this.jwt.verifyAsync(rawToken, {
        secret: settings.refreshSecret,
        algorithms: ['HS256'],
      });
    } catch {
      throw unauthorized();
    }
    if (
      !payload ||
      payload.type !== 'refresh' ||
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string' ||
      typeof payload.jti !== 'string' ||
      !UUID.test(payload.sub) ||
      !UUID.test(payload.sid) ||
      !UUID.test(payload.jti) ||
      !Number.isSafeInteger(payload.exp) ||
      (payload.exp ?? 0) <= Date.now() / 1000
    )
      throw unauthorized();
    const legacy = payload.accountType === undefined && payload.personId === undefined;
    if (
      legacy
        ? type !== 'ADMIN' ||
          !legacyTokenAllowed(payload, auth, lifetimeSeconds(settings.refreshExpiresIn))
        : payload.accountType !== type ||
          typeof payload.personId !== 'string' ||
          !UUID.test(payload.personId)
    )
      throw unauthorized();
    const owner = ownerWhere(type, payload.sub);
    const rotated = await this.prisma.base.$transaction(async (tx) => {
      await lockAccount(tx, type, payload.sub);
      const old = await tx.refreshToken.findFirst({
        where: {
          id: payload.jti,
          ...owner,
          sessionId: payload.sid,
          tokenHash: hashToken(rawToken),
          deletedAt: null,
        },
      });
      if (!old || (legacy && old.createdAt.getTime() > (legacyCutoff(auth) ?? 0))) return null;
      if (old.revokedAt || old.replacedByTokenId) {
        const family = await tx.refreshToken.findMany({
          where: { ...owner, familyId: old.familyId },
          select: { sessionId: true },
        });
        await tx.refreshToken.updateMany({
          where: { ...owner, familyId: old.familyId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        await tx.session.updateMany({
          where: {
            ...owner,
            id: { in: family.flatMap((row) => (row.sessionId ? [row.sessionId] : [])) },
            revokedAt: null,
          },
          data: { revokedAt: new Date() },
        });
        return null;
      }
      if (old.expiresAt.getTime() <= Date.now()) return null;
      const account = await requireAccount(tx, type, payload.sub);
      if (!legacy && account.personId !== payload.personId) return null;
      if (
        !(await tx.session.findFirst({
          where: { id: payload.sid, ...owner, revokedAt: null, deletedAt: null },
        }))
      )
        return null;
      const next = await this.issue(tx, account, {
        sessionId: payload.sid,
        familyId: old.familyId,
      });
      await tx.refreshToken.update({
        where: { id: old.id },
        data: { revokedAt: new Date(), replacedByTokenId: next.refreshId },
      });
      return this.toResponse(next);
    });
    if (!rotated) throw unauthorized();
    return rotated;
  }
  async issue(
    tx: AuthTransaction,
    account: Account,
    existing?: { sessionId: string; familyId: string },
  ): Promise<TokenPair & { refreshId: string }> {
    const settings = this.config.getOrThrow<JwtConfig>('jwt');
    const owner = ownerWhere(account.accountType, account.id);
    const sessionId = existing?.sessionId ?? (await tx.session.create({ data: owner })).id;
    const familyId = existing?.familyId ?? randomUUID();
    const refreshId = randomUUID();
    const expiresIn = lifetimeSeconds(settings.accessExpiresIn);
    const refreshLifetime = lifetimeSeconds(settings.refreshExpiresIn);
    const claims = {
      sub: account.id,
      personId: account.personId,
      accountType: account.accountType,
      sid: sessionId,
    };
    const accessToken = await this.jwt.signAsync(
      { ...claims, type: 'access' },
      { secret: settings.accessSecret, algorithm: 'HS256', expiresIn },
    );
    const refreshToken = await this.jwt.signAsync(
      { ...claims, type: 'refresh', jti: refreshId },
      { secret: settings.refreshSecret, algorithm: 'HS256', expiresIn: refreshLifetime },
    );
    await tx.refreshToken.create({
      data: {
        id: refreshId,
        ...owner,
        sessionId,
        familyId,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshLifetime * 1000),
      },
    });
    return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn, refreshId };
  }
  toResponse(tokens: TokenPair): TokenPair {
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenType: tokens.tokenType,
      expiresIn: tokens.expiresIn,
    };
  }
}
