import { UnauthorizedException } from '@nestjs/common';
import type { Prisma } from '@/generated/prisma/client';
import { UserStatus } from '@/generated/prisma/enums';
import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';

export type AuthTransaction = Prisma.TransactionClient;

export function unauthorized(message: string = MESSAGES.INVALID_CREDENTIALS) {
  return new UnauthorizedException({ code: ERROR_CODES.UNAUTHORIZED, message });
}

/** All credential/session mutations lock the user first, then dependent rows. */
export async function lockUser(tx: AuthTransaction, userId: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId}::uuid FOR UPDATE`;
}

export async function requireActiveUser(tx: AuthTransaction, userId: string) {
  const user = await tx.user.findFirst({
    where: { id: userId, deletedAt: null, status: UserStatus.ACTIVE, role: { deletedAt: null } },
  });
  if (!user) throw unauthorized();
  return user;
}

export async function revokeUserAccess(tx: AuthTransaction, userId: string) {
  const now = new Date();
  await tx.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } });
  await tx.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: now },
  });
  await tx.otpVerification.updateMany({
    where: { userId, consumedAt: null },
    data: { consumedAt: now },
  });
  await tx.authChallenge.updateMany({
    where: { userId, consumedAt: null },
    data: { consumedAt: now },
  });
}
