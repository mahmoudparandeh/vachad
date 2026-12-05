import { Injectable } from '@nestjs/common';

import type { PermissionWhereInput } from '@/generated/prisma/models';
import { PrismaService } from '@/prisma/prisma.service';
import type { ListPermissionsQueryDto } from './dto/list-permissions-query.dto';
import type { PermissionResponseDto } from './dto/permission-response.dto';
import { toPermissionResponse } from './rbac.mapper';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListPermissionsQueryDto): Promise<PermissionResponseDto[]> {
    const where: PermissionWhereInput = { deletedAt: null };
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const permissions = await this.prisma.client.permission.findMany({
      where,
      orderBy: { slug: 'asc' },
    });

    return permissions.map(toPermissionResponse);
  }
}
