import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AuthChallengePurpose } from '@/generated/prisma/enums';
import { type AuthTransaction, unauthorized } from './auth-transaction';
import { ownerWhere, type Account } from './account-context';
import type { AuthConfig } from '@config/configuration';
import { legacyProofAllowed } from './legacy-compatibility';

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
function challengeHash(account: Account, purpose: AuthChallengePurpose, token: string) {
  return hashToken(JSON.stringify(['challenge', account.accountType, account.id, purpose, token]));
}
@Injectable()
export class ChallengeService {
  constructor(private readonly config: ConfigService) {}
  async issue(tx: AuthTransaction, account: Account, purpose: AuthChallengePurpose) {
    const challenge = randomBytes(32).toString('base64url');
    const expiresIn = this.config.getOrThrow<number>('auth.challengeTtl');
    const owner = ownerWhere(account.accountType, account.id);
    await tx.authChallenge.updateMany({
      where: { ...owner, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    await tx.authChallenge.create({
      data: {
        ...owner,
        purpose,
        tokenHash: challengeHash(account, purpose, challenge),
        expiresAt: new Date(Date.now() + expiresIn * 1000),
      },
    });
    return { challenge, expiresIn };
  }
  async consume(
    tx: AuthTransaction,
    account: Account,
    purpose: AuthChallengePurpose,
    token: string,
  ) {
    const owner = ownerWhere(account.accountType, account.id);
    const rows = await tx.authChallenge.findMany({
      where: {
        ...owner,
        purpose,
        deletedAt: null,
        consumedAt: null,
        expiresAt: { gt: new Date() },
        tokenHash: {
          in: [
            challengeHash(account, purpose, token),
            ...(account.accountType === 'ADMIN' ? [hashToken(token)] : []),
          ],
        },
      },
    });
    const row = rows.find(
      (candidate) =>
        candidate.tokenHash === challengeHash(account, purpose, token) ||
        (account.accountType === 'ADMIN' &&
          legacyProofAllowed(
            candidate.createdAt,
            candidate.expiresAt,
            this.config.getOrThrow<AuthConfig>('auth'),
            this.config.getOrThrow<number>('auth.challengeTtl'),
          )),
    );
    if (!row) throw unauthorized();
    const consumed = await tx.authChallenge.updateMany({
      where: { id: row.id, ...owner, consumedAt: null },
      data: { consumedAt: new Date() },
    });
    if (consumed.count !== 1) throw unauthorized();
  }
}
