import type { PermissionResponseDto, RoleDetailResponseDto } from '../api/generated-contracts';

export const buildPermission = (overrides: Partial<PermissionResponseDto> = {}): PermissionResponseDto => ({
  id: '01900000-0000-4000-8000-000000000201', name: 'مشاهده شهرها', slug: 'cities.read', createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', ...overrides,
});
export const buildManagedRole = (overrides: Partial<RoleDetailResponseDto> = {}): RoleDetailResponseDto => ({
  id: '01900000-0000-4000-8000-000000000202', name: 'نقش نمونه', slug: 'sample-role', isSystem: false,
  createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', permissions: [buildPermission()], ...overrides,
});
