import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { JwtConfig } from '@config/configuration';
import type { AuthTransaction } from './auth-transaction';
import { hashToken } from './challenge.service';
import { PrismaService } from '@/prisma/prisma.service';
import { lockUser, requireActiveUser, unauthorized } from './auth-transaction';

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

@Injectable()
export class TokenService {
  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async refresh(rawToken: string): Promise<TokenPair> {
    let payload: { sub: string; sid: string; jti: string; type: string; exp?: number };
    try {
      payload = await this.jwt.verifyAsync(rawToken, {
        secret: this.config.getOrThrow<string>('jwt.refreshSecret'),
        algorithms: ['HS256'],
      });
    } catch {
      throw unauthorized();
    }
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (
      !payload ||
      payload.type !== 'refresh' ||
      typeof payload.sub !== 'string' ||
      typeof payload.sid !== 'string' ||
      typeof payload.jti !== 'string' ||
      !uuid.test(payload.sub) ||
      !uuid.test(payload.sid) ||
      !uuid.test(payload.jti) ||
      !Number.isSafeInteger(payload.exp) ||
      (payload.exp ?? 0) <= Date.now() / 1000
    )
      throw unauthorized();
    const rotated = await this.prisma.base.$transaction(async (tx) => {
      await lockUser(tx, payload.sub);
      // Raw client is deliberate: reuse detection must see revoked tokens.
      const old = await tx.refreshToken.findFirst({
        where: {
          id: payload.jti,
          userId: payload.sub,
          sessionId: payload.sid,
          tokenHash: hashToken(rawToken),
          deletedAt: null,
        },
      });
      if (!old) return null;
      if (old.revokedAt || old.replacedByTokenId) {
        const family = await tx.refreshToken.findMany({
          where: { familyId: old.familyId },
          select: { sessionId: true },
        });
        await tx.refreshToken.updateMany({
          where: { familyId: old.familyId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        await tx.session.updateMany({
          where: {
            id: { in: family.flatMap((item) => (item.sessionId ? [item.sessionId] : [])) },
            userId: old.userId,
            revokedAt: null,
          },
          data: { revokedAt: new Date() },
        });
        return null; // Returning commits revocation; throwing here would roll it back.
      }
      if (old.expiresAt.getTime() <= Date.now()) return null;
      await requireActiveUser(tx, old.userId);
      const session = await tx.session.findFirst({
        where: { id: payload.sid, userId: payload.sub, revokedAt: null, deletedAt: null },
      });
      if (!session) return null;
      const next = await this.issue(tx, old.userId, {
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
    userId: string,
    existing?: { sessionId: string; familyId: string },
  ): Promise<TokenPair & { refreshId: string }> {
    const settings = this.config.getOrThrow<JwtConfig>('jwt');
    const sessionId = existing?.sessionId ?? (await tx.session.create({ data: { userId } })).id;
    const familyId = existing?.familyId ?? randomUUID();
    const refreshId = randomUUID();
    const expiresIn = lifetimeSeconds(settings.accessExpiresIn);
    const refreshLifetime = lifetimeSeconds(settings.refreshExpiresIn);
    const accessToken = await this.jwt.signAsync(
      { sub: userId, sid: sessionId, type: 'access' },
      { secret: settings.accessSecret, algorithm: 'HS256', expiresIn },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: userId, sid: sessionId, type: 'refresh', jti: refreshId },
      { secret: settings.refreshSecret, algorithm: 'HS256', expiresIn: refreshLifetime },
    );
    await tx.refreshToken.create({
      data: {
        id: refreshId,
        userId,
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
