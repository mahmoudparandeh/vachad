import { SetMetadata } from '@nestjs/common';
import type { Person, Prisma } from '@/generated/prisma/client';
import { UserStatus } from '@/generated/prisma/enums';
import { unauthorized } from './auth-transaction';

export type AccountType = 'ADMIN' | 'WEBSITE';
export const ACCOUNT_CONTEXT_KEY = 'auth:account-context';
export const AuthContext = (type: AccountType) => SetMetadata(ACCOUNT_CONTEXT_KEY, type);
export interface Account {
  id: string;
  accountType: AccountType;
  personId: string;
  person: Person;
  password: string | null;
  roleId?: string;
  roleSlug?: string;
}
export function ownerWhere(type: AccountType, id: string) {
  return type === 'ADMIN'
    ? { userId: id, websiteUserId: null }
    : { userId: null, websiteUserId: id };
}
export async function loadAccount(
  tx: Prisma.TransactionClient,
  type: AccountType,
  id: string,
): Promise<Account | null> {
  if (type === 'ADMIN') {
    const row = await tx.user.findFirst({
      where: {
        id,
        deletedAt: null,
        status: UserStatus.ACTIVE,
        person: { deletedAt: null },
        role: { deletedAt: null },
      },
      include: { person: true, role: true },
    });
    return row?.person
      ? {
          id: row.id,
          accountType: type,
          personId: row.person.id,
          person: row.person,
          password: row.password,
          roleId: row.roleId,
          roleSlug: row.role.slug,
        }
      : null;
  }
  const row = await tx.websiteUser.findFirst({
    where: { id, deletedAt: null, status: UserStatus.ACTIVE, person: { deletedAt: null } },
    include: { person: true },
  });
  return row
    ? {
        id: row.id,
        accountType: type,
        personId: row.person.id,
        person: row.person,
        password: row.password,
      }
    : null;
}
export async function requireAccount(
  tx: Prisma.TransactionClient,
  type: AccountType,
  id: string,
  nationalCode?: string,
) {
  const account = await loadAccount(tx, type, id);
  if (!account || (nationalCode !== undefined && account.person.nationalCode !== nationalCode))
    throw unauthorized();
  return account;
}
/** Stable lock order: shared Person first, then the explicit account. */
export async function lockAccount(tx: Prisma.TransactionClient, type: AccountType, id: string) {
  const row =
    type === 'ADMIN'
      ? await tx.user.findUnique({ where: { id }, select: { personId: true } })
      : await tx.websiteUser.findUnique({ where: { id }, select: { personId: true } });
  if (row?.personId)
    await tx.$queryRaw`SELECT id FROM persons WHERE id=${row.personId}::uuid FOR UPDATE`;
  if (type === 'ADMIN') await tx.$queryRaw`SELECT id FROM users WHERE id=${id}::uuid FOR UPDATE`;
  else await tx.$queryRaw`SELECT id FROM website_users WHERE id=${id}::uuid FOR UPDATE`;
}
