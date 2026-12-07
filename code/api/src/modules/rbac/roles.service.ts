import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { SUPER_ADMIN_ROLE_SLUG, SYSTEM_ROLE_SLUGS } from '@common/constants/rbac.constants';
import { buildPaginationMeta, normalizePagination } from '@common/utils/pagination';
import type {
  PermissionWhereInput,
  RoleOrderByWithRelationInput,
  RolePermissionWhereInput,
  RoleWhereInput,
} from '@/generated/prisma/models';
import { PrismaService } from '@/prisma/prisma.service';
import { activeRelationWhere } from '@/prisma/soft-delete.helpers';
import type { AssignPermissionsDto } from './dto/assign-permissions.dto';
import type { CreateRoleDto } from './dto/create-role.dto';
import type { ListRolesQueryDto } from './dto/list-roles-query.dto';
import type {
  RoleDetailResponseDto,
  RoleListResponseDto,
  RolePermissionsResponseDto,
  RoleResponseDto,
} from './dto/role-response.dto';
import type { UpdateRoleDto } from './dto/update-role.dto';
import { toPermissionResponse, toRoleDetailResponse, toRoleResponse } from './rbac.mapper';

const ROLE_SORT_FIELDS: ReadonlySet<string> = new Set(['name', 'slug', 'createdAt', 'updatedAt']);

@Injectable()
export class RolesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateRoleDto): Promise<RoleResponseDto> {
    const existing = await this.prisma.base.role.findFirst({
      where: { OR: [{ slug: dto.slug }, { name: dto.name }] },
      select: { slug: true },
    });

    if (existing) {
      throw new ConflictException({
        code: ERROR_CODES.CONFLICT,
        message: existing.slug === dto.slug ? MESSAGES.ROLE_SLUG_EXISTS : MESSAGES.ROLE_NAME_EXISTS,
      });
    }

    const role = await this.prisma.client.role.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        status: dto.status ?? true,
        ...(dto.description !== undefined ? { description: dto.description } : {}),
      },
    });

    return toRoleResponse(role);
  }

  async findAll(query: ListRolesQueryDto): Promise<RoleListResponseDto> {
    const pagination = normalizePagination(query);
    const where: RoleWhereInput = {};
    if (query.status !== undefined) where.status = query.status;
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { slug: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const orderBy = this.buildOrderBy(query.sortBy, query.sortOrder);

    const [total, roles] = await Promise.all([
      this.prisma.client.role.count({ where }),
      this.prisma.client.role.findMany({
        where,
        orderBy,
        skip: pagination.skip,
        take: pagination.take,
      }),
    ]);

    return {
      items: roles.map(toRoleResponse),
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async findOne(id: string): Promise<RoleDetailResponseDto> {
    const role = await this.prisma.client.role.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        description: true,
        createdAt: true,
        updatedAt: true,
        rolePermissions: {
          where: activeRelationWhere<RolePermissionWhereInput>({
            permission: activeRelationWhere<PermissionWhereInput>(),
          }),
          select: { permission: true },
        },
      },
    });

    if (!role) {
      throw this.roleNotFound();
    }

    return toRoleDetailResponse(
      role,
      role.rolePermissions.map((assignment) => assignment.permission),
    );
  }

  async update(id: string, dto: UpdateRoleDto): Promise<RoleDetailResponseDto> {
    const existing = await this.prisma.client.role.findUnique({
      where: { id },
      select: { id: true, slug: true },
    });

    if (!existing) {
      throw this.roleNotFound();
    }

    if (SYSTEM_ROLE_SLUGS.includes(existing.slug) && dto.slug && dto.slug !== existing.slug) {
      throw new BadRequestException({
        code: ERROR_CODES.BAD_REQUEST,
        message: MESSAGES.SYSTEM_ROLE_PROTECTED,
      });
    }

    if (dto.slug || dto.name) {
      const conflict = await this.prisma.base.role.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(dto.slug ? [{ slug: dto.slug }] : []),
            ...(dto.name ? [{ name: dto.name }] : []),
          ],
        },
        select: { slug: true },
      });

      if (conflict) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message:
            dto.slug && conflict.slug === dto.slug
              ? MESSAGES.ROLE_SLUG_EXISTS
              : MESSAGES.ROLE_NAME_EXISTS,
        });
      }
    }

    const data = {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
      ...(dto.description !== undefined ? { description: dto.description } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    };
    if (dto.status !== undefined) {
      await this.prisma.base.$transaction(async (tx) => {
        // Same role lock as selection/assignment; no account/session data is rewritten.
        await tx.$queryRaw`SELECT id FROM roles WHERE id=${id}::uuid FOR UPDATE`;
        const current = await tx.role.findUnique({
          where: { id, deletedAt: null },
          select: { slug: true, status: true },
        });
        if (!current) throw this.roleNotFound();
        if (dto.status === false && current.status && current.slug === SUPER_ADMIN_ROLE_SLUG) {
          await tx.$queryRaw`SELECT pg_advisory_xact_lock(724631207)::text`;
          const activeAdmins = await tx.userRole.count({
            where: {
              roleId: id,
              deletedAt: null,
              user: { status: 'ACTIVE', deletedAt: null, person: { deletedAt: null } },
            },
          });
          // Disabling this unique system role would disable every active superadmin.
          if (activeAdmins)
            throw new ForbiddenException({
              code: 'LAST_ACTIVE_SUPER_ADMIN',
              message: 'غیرفعال‌کردن نقش آخرین مدیر کل فعال مجاز نیست.',
            });
        }
        await tx.role.update({ where: { id, deletedAt: null }, data });
      });
    } else await this.prisma.client.role.update({ where: { id }, data });

    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.prisma.base.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM roles WHERE id = ${id}::uuid FOR UPDATE`;
      const role = await tx.role.findUnique({
        where: { id, deletedAt: null },
        select: { id: true, slug: true },
      });

      if (!role) {
        throw this.roleNotFound();
      }

      if (SYSTEM_ROLE_SLUGS.includes(role.slug)) {
        throw new BadRequestException({
          code: ERROR_CODES.BAD_REQUEST,
          message: MESSAGES.SYSTEM_ROLE_PROTECTED,
        });
      }

      const assignedUsers = await tx.userRole.count({
        where: { roleId: id, deletedAt: null, user: { deletedAt: null } },
      });
      if (assignedUsers > 0) {
        throw new ConflictException({
          code: ERROR_CODES.CONFLICT,
          message: MESSAGES.ROLE_IN_USE,
        });
      }

      // Soft delete the assignments first so permission resolution never sees a
      // half-deleted role, then soft delete the role itself.
      await tx.rolePermission.updateMany({
        where: { roleId: id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      await tx.role.update({ where: { id, deletedAt: null }, data: { deletedAt: new Date() } });
    });
  }

  async listPermissions(roleId: string): Promise<RolePermissionsResponseDto> {
    const role = await this.prisma.client.role.findUnique({
      where: { id: roleId },
      select: {
        id: true,
        rolePermissions: {
          where: activeRelationWhere<RolePermissionWhereInput>({
            permission: activeRelationWhere<PermissionWhereInput>(),
          }),
          select: { permission: true },
        },
      },
    });

    if (!role) {
      throw this.roleNotFound();
    }

    return {
      roleId: role.id,
      permissions: role.rolePermissions.map((assignment) =>
        toPermissionResponse(assignment.permission),
      ),
    };
  }

  async assignPermissions(
    roleId: string,
    dto: AssignPermissionsDto,
  ): Promise<RolePermissionsResponseDto> {
    await this.prisma.base.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM roles WHERE id = ${roleId}::uuid FOR UPDATE`;
      const role = await tx.role.findUnique({
        where: { id: roleId, deletedAt: null },
        select: { id: true },
      });

      if (!role) {
        throw this.roleNotFound();
      }

      const permissions = await tx.permission.findMany({
        where: { id: { in: dto.permissionIds }, deletedAt: null },
        select: { id: true },
      });

      if (permissions.length !== dto.permissionIds.length) {
        throw new NotFoundException({
          code: ERROR_CODES.NOT_FOUND,
          message: MESSAGES.PERMISSION_NOT_FOUND,
        });
      }

      // Assignment replaces the whole set: grants that are not part of the
      // request are soft-deleted, listed ones are (re)activated.
      await tx.rolePermission.updateMany({
        where: { roleId, permissionId: { notIn: dto.permissionIds }, deletedAt: null },
        data: { deletedAt: new Date() },
      });

      // `upsert` is intentionally not rewritten by the soft-delete extension, so
      // re-assigning a previously removed permission restores the same row.
      await Promise.all(
        dto.permissionIds.map((permissionId) =>
          tx.rolePermission.upsert({
            where: { roleId_permissionId: { roleId, permissionId } },
            create: { roleId, permissionId },
            update: { deletedAt: null },
          }),
        ),
      );
    });

    return this.listPermissions(roleId);
  }

  async removePermission(
    roleId: string,
    permissionId: string,
  ): Promise<RolePermissionsResponseDto> {
    const role = await this.prisma.client.role.findUnique({
      where: { id: roleId },
      select: { id: true },
    });

    if (!role) {
      throw this.roleNotFound();
    }

    const assignment = await this.prisma.client.rolePermission.findUnique({
      where: { roleId_permissionId: { roleId, permissionId } },
      select: { id: true },
    });

    if (!assignment) {
      throw new NotFoundException({
        code: ERROR_CODES.NOT_FOUND,
        message: MESSAGES.ROLE_PERMISSION_NOT_FOUND,
      });
    }

    await this.prisma.client.rolePermission.delete({
      where: { roleId_permissionId: { roleId, permissionId } },
    });

    return this.listPermissions(roleId);
  }

  private buildOrderBy(
    sortBy: string | undefined,
    sortOrder: 'asc' | 'desc' | undefined,
  ): RoleOrderByWithRelationInput {
    const field = sortBy && ROLE_SORT_FIELDS.has(sortBy) ? sortBy : 'createdAt';
    return { [field]: sortOrder ?? 'desc' };
  }

  private roleNotFound(): NotFoundException {
    return new NotFoundException({
      code: ERROR_CODES.NOT_FOUND,
      message: MESSAGES.ROLE_NOT_FOUND,
    });
  }
}
