import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthChallengePurpose } from '@/generated/prisma/enums';
import { type AuthTransaction, unauthorized } from './auth-transaction';
import { MESSAGES } from '@common/constants/messages.fa';

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class ChallengeService {
  constructor(private readonly config: ConfigService) {}
  async issue(tx: AuthTransaction, userId: string, purpose: AuthChallengePurpose) {
    const challenge = randomBytes(32).toString('base64url');
    const expiresIn = this.config.getOrThrow<number>('auth.challengeTtl');
    await tx.authChallenge.updateMany({
      where: { userId, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    await tx.authChallenge.create({
      data: {
        userId,
        purpose,
        tokenHash: hashToken(challenge),
        expiresAt: new Date(Date.now() + expiresIn * 1000),
      },
    });
    return { challenge, expiresIn };
  }
  async consume(tx: AuthTransaction, userId: string, purpose: AuthChallengePurpose, token: string) {
    const updated = await tx.authChallenge.updateMany({
      where: {
        userId,
        purpose,
        tokenHash: hashToken(token),
        deletedAt: null,
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { consumedAt: new Date() },
    });
    if (updated.count !== 1) throw unauthorized(MESSAGES.CHALLENGE_INVALID);
  }
}
