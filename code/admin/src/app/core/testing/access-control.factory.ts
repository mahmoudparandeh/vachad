import type { PermissionResponseDto, RoleDetailResponseDto, RoleListResponseDto } from '../api/generated-contracts';
import { EMPTY_VALUE } from '../../feature/configuration/model/role.const';
import type { RoleFormValue } from '../../feature/configuration/model/role.model';

export const buildPermission = (overrides: Partial<PermissionResponseDto> = {}): PermissionResponseDto => ({
  id: '01900000-0000-4000-8000-000000000201', name: 'مشاهده شهرها', slug: 'cities.read', createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', ...overrides,
});
export const buildManagedRole = (overrides: Partial<RoleDetailResponseDto> = {}): RoleDetailResponseDto => ({
  id: '01900000-0000-4000-8000-000000000202', name: 'نقش نمونه', slug: 'sample-role', isSystem: false, status: true,
  createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', permissions: [buildPermission()], ...overrides,
});

export const buildRoleForm = (overrides: Partial<RoleFormValue> = {}): RoleFormValue => ({
  ...EMPTY_VALUE, name: 'نقش نمونه', slug: 'sample-role', permissions: [], ...overrides,
});

export const buildRolePage = (items = [buildManagedRole()]): RoleListResponseDto => ({
  items, meta: { page: 1, limit: 100, total: items.length, totalPages: 1 },
});
