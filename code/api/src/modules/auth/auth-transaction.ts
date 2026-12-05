import { UnauthorizedException } from '@nestjs/common';
import type { Prisma } from '@/generated/prisma/client';
import { UserStatus } from '@/generated/prisma/enums';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { lockAccount, ownerWhere, type AccountType } from './account-context';

export type AuthTransaction = Prisma.TransactionClient;

export function unauthorized(message: string = MESSAGES.INVALID_CREDENTIALS) {
  return new UnauthorizedException({ code: ERROR_CODES.UNAUTHORIZED, message });
}

/** All credential/session mutations lock the user first, then dependent rows. */
export async function lockUser(tx: AuthTransaction, userId: string): Promise<void> {
  await lockAccount(tx, 'ADMIN', userId);
}

export async function requireActiveUser(tx: AuthTransaction, userId: string) {
  const user = await tx.user.findFirst({
    where: { id: userId, deletedAt: null, status: UserStatus.ACTIVE, role: { deletedAt: null } },
  });
  if (!user) throw unauthorized();
  return user;
}

export async function revokeUserAccess(tx: AuthTransaction, userId: string) {
  return revokeAccountAccess(tx, 'ADMIN', userId);
}

export async function revokeAccountAccess(tx: AuthTransaction, type: AccountType, id: string) {
  const now = new Date();
  const owner = ownerWhere(type, id);
  await tx.session.updateMany({ where: { ...owner, revokedAt: null }, data: { revokedAt: now } });
  await tx.refreshToken.updateMany({
    where: { ...owner, revokedAt: null },
    data: { revokedAt: now },
  });
  await tx.otpVerification.updateMany({
    where: { ...owner, consumedAt: null },
    data: { consumedAt: now },
  });
  await tx.authChallenge.updateMany({
    where: { ...owner, consumedAt: null },
    data: { consumedAt: now },
  });
}
