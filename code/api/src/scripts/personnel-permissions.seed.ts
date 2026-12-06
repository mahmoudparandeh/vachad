import type { Prisma } from '@/generated/prisma/client';
import { PERMISSION_DEFINITIONS, SUPER_ADMIN_ROLE_SLUG } from '@common/constants/rbac.constants';

/** Add only this feature's vocabulary/grants. No account, system-role, reference or company writes. */
export async function seedPersonnelPermissions(
  tx: Prisma.TransactionClient,
  prefix: 'personnel.' | 'personnel-companions.' | 'persons.' = 'personnel.',
): Promise<void> {
  const role = await tx.role.findUniqueOrThrow({
    where: { slug: SUPER_ADMIN_ROLE_SLUG, deletedAt: null },
    select: { id: true },
  });
  for (const definition of PERMISSION_DEFINITIONS.filter((item) => item.slug.startsWith(prefix))) {
    const permission = await tx.permission.upsert({
      where: { slug: definition.slug },
      create: definition,
      update: {},
      select: { id: true },
    });
    const grant = await tx.rolePermission.findUnique({
      where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
      select: { id: true, deletedAt: true },
    });
    if (!grant)
      await tx.rolePermission.create({ data: { roleId: role.id, permissionId: permission.id } });
    else if (grant.deletedAt)
      await tx.rolePermission.update({ where: { id: grant.id }, data: { deletedAt: null } });
  }
}
