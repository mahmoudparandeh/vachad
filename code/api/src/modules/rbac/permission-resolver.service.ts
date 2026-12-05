import { Injectable } from '@nestjs/common';

import type { PermissionSlug } from '@common/constants/rbac.constants';
import type { PermissionWhereInput } from '@/generated/prisma/models';
import { PrismaService } from '@/prisma/prisma.service';
import { activeRelationWhere } from '@/prisma/soft-delete.helpers';

/**
 * Resolves permissions from the database on demand. The result is never cached
 * across requests so a role change takes effect on the next request, as
 * required by the stage-1 specification.
 */
@Injectable()
export class PermissionResolver {
  constructor(private readonly prisma: PrismaService) {}

  async getPermissionSlugs(roleId: string): Promise<Set<string>> {
    const rows = await this.prisma.client.rolePermission.findMany({
      where: {
        roleId,
        role: { deletedAt: null },
        permission: activeRelationWhere<PermissionWhereInput>(),
      },
      select: { permission: { select: { slug: true } } },
    });

    return new Set(rows.map((row) => row.permission.slug));
  }

  async hasPermission(roleId: string, permission: PermissionSlug): Promise<boolean> {
    const count = await this.prisma.client.rolePermission.count({
      where: {
        roleId,
        role: { deletedAt: null },
        permission: activeRelationWhere<PermissionWhereInput>({ slug: permission }),
      },
    });

    return count > 0;
  }
}
