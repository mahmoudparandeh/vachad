import { SYSTEM_ROLE_SLUGS } from '@common/constants/rbac.constants';
import type { PermissionResponseDto } from './dto/permission-response.dto';
import type { RoleDetailResponseDto, RoleResponseDto } from './dto/role-response.dto';

/** Structural shapes keep mappers independent of Prisma-generated payloads. */
export interface PermissionLike {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoleLike {
  id: string;
  name: string;
  slug: string;
  status: boolean;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toPermissionResponse(permission: PermissionLike): PermissionResponseDto {
  return {
    id: permission.id,
    name: permission.name,
    slug: permission.slug,
    description: permission.description,
    createdAt: permission.createdAt.toISOString(),
    updatedAt: permission.updatedAt.toISOString(),
  };
}

export function toRoleResponse(role: RoleLike): RoleResponseDto {
  return {
    id: role.id,
    name: role.name,
    slug: role.slug,
    status: role.status,
    description: role.description,
    isSystem: SYSTEM_ROLE_SLUGS.includes(role.slug),
    createdAt: role.createdAt.toISOString(),
    updatedAt: role.updatedAt.toISOString(),
  };
}

export function toRoleDetailResponse(
  role: RoleLike,
  permissions: PermissionLike[],
): RoleDetailResponseDto {
  return {
    ...toRoleResponse(role),
    permissions: permissions.map(toPermissionResponse),
  };
}
