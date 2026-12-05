import { randomUUID } from 'node:crypto';
import type { Permission } from '@/generated/prisma/client';

export function permissionRowFactory(overrides: Partial<Permission> = {}): Permission {
  const suffix = randomUUID();
  return {
    id: suffix,
    name: `مجوز ${suffix}`,
    slug: `permission-${suffix}`,
    description: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    deletedAt: null,
    ...overrides,
  };
}

export function permissionBatchFactory(count = 25) {
  const prefix = `permissions-${randomUUID()}`;
  const rows = Array.from({ length: count }, (_, index) =>
    permissionRowFactory({
      name: `مجوز ${prefix} ${index}`,
      slug: `${prefix}-${String(index).padStart(3, '0')}`,
    }),
  );
  return { prefix, rows };
}

export function permissionResponseFactory(row: Permission) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
