import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { AuthTransaction } from './auth-transaction';

export const ROLE_SELECTION_REQUIRED = 'ROLE_SELECTION_REQUIRED';
export function roleSelectionRequired() {
  return new UnauthorizedException({
    code: ROLE_SELECTION_REQUIRED,
    message: 'انتخاب نقش برای ادامه الزامی است.',
  });
}
export function noUsableRoles() {
  return new ForbiddenException({
    code: 'NO_USABLE_ROLES',
    message:
      'هیچ نقش قابل استفاده‌ای به این حساب اختصاص داده نشده است. با مدیر سامانه تماس بگیرید.',
  });
}
export async function assignedRoles(tx: AuthTransaction, userId: string) {
  const rows = await tx.userRole.findMany({
    where: { userId, deletedAt: null, role: { deletedAt: null, status: true } },
    select: { role: { select: { id: true, name: true, slug: true } } },
    orderBy: { roleId: 'asc' },
  });
  return rows.map((row) => row.role);
}
export async function assignedRole(tx: AuthTransaction, userId: string, roleId: string) {
  return tx.userRole.findFirst({
    where: { userId, roleId, deletedAt: null, role: { deletedAt: null, status: true } },
    select: { role: { select: { id: true, name: true, slug: true } } },
  });
}
/** Caller holds Person/account lock; role deletion and grant changes serialize here. */
export async function lockAssignedRole(tx: AuthTransaction, userId: string, roleId: string) {
  await tx.$queryRaw`SELECT id FROM roles WHERE id=${roleId}::uuid FOR SHARE`;
  const row = await assignedRole(tx, userId, roleId);
  if (!row)
    throw new ForbiddenException({
      code: 'ROLE_NOT_ASSIGNED',
      message: 'نقش انتخاب‌شده برای این حساب قابل استفاده نیست.',
    });
  return row.role;
}
