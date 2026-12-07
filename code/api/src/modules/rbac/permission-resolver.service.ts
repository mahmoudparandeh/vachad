import { Injectable } from '@nestjs/common';

import type { PermissionSlug } from '@common/constants/rbac.constants';
import type { PermissionWhereInput } from '@/generated/prisma/models';
import { PrismaService } from '@/prisma/prisma.service';
import { activeRelationWhere } from '@/prisma/soft-delete.helpers';
import type { AuthTransaction } from '@modules/auth/auth-transaction';

/** Also usable inside role-selection transactions; never reads another assigned role. */
export async function resolveRolePermissions(
  client: Pick<AuthTransaction, 'rolePermission'>,
  roleId: string,
): Promise<string[]> {
  const rows = await client.rolePermission.findMany({
    where: {
      roleId,
      deletedAt: null,
      role: { deletedAt: null, status: true },
      permission: activeRelationWhere<PermissionWhereInput>(),
    },
    select: { permission: { select: { slug: true } } },
  });
  return [...new Set(rows.map((row) => row.permission.slug))].sort();
}

/**
 * Resolves permissions from the database on demand. The result is never cached
 * across requests so a role change takes effect on the next request, as
 * required by the stage-1 specification.
 */
@Injectable()
export class PermissionResolver {
  constructor(private readonly prisma: PrismaService) {}

  async getPermissionSlugs(roleId: string): Promise<Set<string>> {
    return new Set(await resolveRolePermissions(this.prisma.base, roleId));
  }

  async hasPermission(roleId: string, permission: PermissionSlug): Promise<boolean> {
    const count = await this.prisma.client.rolePermission.count({
      where: {
        roleId,
        deletedAt: null,
        role: { deletedAt: null, status: true },
        permission: activeRelationWhere<PermissionWhereInput>({ slug: permission }),
      },
    });

    return count > 0;
  }
}
