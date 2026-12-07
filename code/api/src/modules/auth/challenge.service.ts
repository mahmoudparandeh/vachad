import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthChallengePurpose } from '@/generated/prisma/enums';
import { type AuthTransaction, unauthorized } from './auth-transaction';
import { ownerWhere, type Account } from './account-context';
import type { AuthConfig } from '@config/configuration';
import { legacyProofAllowed } from './legacy-compatibility';
import { assignedRoles, noUsableRoles } from './role-context';

export function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
function challengeHash(account: Account, purpose: AuthChallengePurpose, token: string) {
  if (purpose === AuthChallengePurpose.ROLE_SELECTION) return roleSelectionHash(token);
  return hashToken(JSON.stringify(['challenge', account.accountType, account.id, purpose, token]));
}
export function roleSelectionHash(token: string) {
  return hashToken(JSON.stringify(['challenge', 'ADMIN', 'ROLE_SELECTION', token]));
}
@Injectable()
export class ChallengeService {
  constructor(private readonly config: ConfigService) {}
  async roleSelection(tx: AuthTransaction, account: Account, sessionId?: string) {
    if (account.accountType !== 'ADMIN') throw unauthorized();
    const roles = await assignedRoles(tx, account.id);
    if (!roles.length) throw noUsableRoles();
    const selectionToken = randomBytes(32).toString('base64url');
    const expiresIn = Math.min(300, this.config.getOrThrow<number>('auth.challengeTtl'));
    await tx.authChallenge.create({
      data: {
        ...ownerWhere('ADMIN', account.id),
        purpose: AuthChallengePurpose.ROLE_SELECTION,
        tokenHash: roleSelectionHash(selectionToken),
        sessionId: sessionId ?? null,
        expiresAt: new Date(Date.now() + expiresIn * 1000),
      },
    });
    return { requiresRoleSelection: true as const, selectionToken, roles, expiresIn };
  }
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
            ...(account.accountType === 'ADMIN' && purpose !== AuthChallengePurpose.ROLE_SELECTION
              ? [hashToken(token)]
              : []),
          ],
        },
      },
    });
    const row = rows.find(
      (candidate) =>
        candidate.tokenHash === challengeHash(account, purpose, token) ||
        (account.accountType === 'ADMIN' &&
          purpose !== AuthChallengePurpose.ROLE_SELECTION &&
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
