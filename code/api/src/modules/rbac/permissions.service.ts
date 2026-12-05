import { Injectable } from '@nestjs/common';

import { buildPaginationMeta, normalizePagination } from '@common/utils/pagination';
import type { PermissionWhereInput } from '@/generated/prisma/models';
import { PrismaService } from '@/prisma/prisma.service';
import type { ListPermissionsQueryDto } from './dto/list-permissions-query.dto';
import type { PermissionListResponseDto } from './dto/permission-response.dto';
import { toPermissionResponse } from './rbac.mapper';

@Injectable()
export class PermissionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: ListPermissionsQueryDto): Promise<PermissionListResponseDto> {
    const pagination = normalizePagination(query);
    const where: PermissionWhereInput = {};
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, permissions] = await Promise.all([
      this.prisma.client.permission.count({ where }),
      this.prisma.client.permission.findMany({
        where,
        orderBy: { slug: 'asc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
    ]);

    return {
      items: permissions.map(toPermissionResponse),
      meta: buildPaginationMeta(total, pagination),
    };
  }
}
