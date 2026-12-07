import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import type { PrismaService } from '@/prisma/prisma.service';
import { RolesService } from './roles.service';

interface PrismaMock {
  base: {
    $transaction: jest.Mock;
    role: { findFirst: jest.Mock };
    rolePermission: { upsert: jest.Mock };
  };
  client: {
    role: {
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      count: jest.Mock;
      findMany: jest.Mock;
      delete: jest.Mock;
    };
    userRole: { count: jest.Mock };
    permission: { findMany: jest.Mock };
    rolePermission: {
      deleteMany: jest.Mock;
      updateMany: jest.Mock;
      findUnique: jest.Mock;
      delete: jest.Mock;
    };
  };
}

function createHarness(): { service: RolesService; prisma: PrismaMock } {
  const prisma: PrismaMock = {
    base: {
      $transaction: jest.fn(),
      role: { findFirst: jest.fn().mockResolvedValue(null) },
      rolePermission: { upsert: jest.fn().mockResolvedValue({}) },
    },
    client: {
      role: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
        delete: jest.fn(),
      },
      userRole: { count: jest.fn().mockResolvedValue(0) },
      permission: { findMany: jest.fn().mockResolvedValue([]) },
      rolePermission: {
        deleteMany: jest.fn(),
        updateMany: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
      },
    },
  };

  prisma.base.$transaction.mockImplementation((callback: (tx: unknown) => unknown) =>
    callback({
      ...prisma.client,
      $queryRaw: jest.fn(),
      rolePermission: {
        ...prisma.client.rolePermission,
        upsert: prisma.base.rolePermission.upsert,
      },
    }),
  );
  return { service: new RolesService(prisma as unknown as PrismaService), prisma };
}

const permissionRow = {
  id: 'perm-1',
  name: 'مشاهده کاربران',
  slug: 'users.read',
  description: null,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('RolesService', () => {
  describe('create', () => {
    it('returns a disabled role status without exposing persistence fields', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.create.mockResolvedValue(roleRow(false));

      const role = await service.create({ name: 'Support', slug: 'support', status: false });

      expect(role).toMatchObject({ status: false, slug: 'support' });
      expect(role).not.toHaveProperty('deletedAt');
      expect(prisma.client.role.create).toHaveBeenCalledWith({
        data: {
          name: 'Support',
          slug: 'support',
          status: false,
        },
      });
    });
    it('rejects a duplicate slug', async () => {
      const { service, prisma } = createHarness();
      prisma.base.role.findFirst.mockResolvedValue({ slug: 'support' });

      const error: unknown = await service
        .create({ name: 'پشتیبانی', slug: 'support' })
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ConflictException);
    });

    it('creates a custom role and marks it as non-system', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.create.mockResolvedValue({
        id: 'role-1',
        name: 'پشتیبانی',
        slug: 'support',
        description: null,
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      });

      const role = await service.create({ name: 'پشتیبانی', slug: 'support' });

      expect(role).toMatchObject({ id: 'role-1', slug: 'support', isSystem: false });
    });
  });

  describe('update', () => {
    it('refuses to disable the role that supplies all active superadmins', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.findUnique.mockResolvedValue({ ...roleRow(), slug: 'super-admin' });
      prisma.client.userRole.count.mockResolvedValue(1);
      await expect(service.update('role-1', { status: false })).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(prisma.client.role.update).not.toHaveBeenCalled();
    });

    it('preserves an inactive role status when a wording-only update omits it', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.findUnique.mockResolvedValue({ ...roleRow(false), rolePermissions: [] });
      expect(await service.update('role-1', { name: 'Support team' })).toMatchObject({
        status: false,
      });
      expect(prisma.client.role.update).toHaveBeenCalledWith({
        where: { id: 'role-1' },
        data: { name: 'Support team' },
      });
    });
    it('prevents renaming the slug of a system role', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.findUnique.mockResolvedValue({ id: 'role-1', slug: 'admin' });

      const error: unknown = await service
        .update('role-1', { slug: 'administrators' })
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BadRequestException);
    });
  });

  describe('remove', () => {
    it('refuses to delete a system role', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.findUnique.mockResolvedValue({ id: 'role-1', slug: 'admin' });

      const error: unknown = await service.remove('role-1').catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BadRequestException);
    });

    it('refuses to delete a role that is still assigned to users', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.findUnique.mockResolvedValue({ id: 'role-1', slug: 'support' });
      prisma.client.userRole.count.mockResolvedValue(2);

      const error: unknown = await service.remove('role-1').catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ConflictException);
    });

    it('soft deletes the assignments before the role', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.findUnique.mockResolvedValue({ id: 'role-1', slug: 'support' });

      await service.remove('role-1');

      expect(prisma.client.rolePermission.updateMany).toHaveBeenCalledWith({
        where: { roleId: 'role-1', deletedAt: null },
        data: { deletedAt: expect.any(Date) as unknown },
      });
      expect(prisma.client.role.update).toHaveBeenCalledWith({
        where: { id: 'role-1', deletedAt: null },
        data: { deletedAt: expect.any(Date) as unknown },
      });
    });
  });

  describe('assignPermissions', () => {
    it('rejects ids that do not exist', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.findUnique.mockResolvedValue({ id: 'role-1' });
      prisma.client.permission.findMany.mockResolvedValue([{ id: 'perm-1' }]);

      const error: unknown = await service
        .assignPermissions('role-1', { permissionIds: ['perm-1', 'missing'] })
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(NotFoundException);
    });

    it('replaces the existing set and restores previously removed grants', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.findUnique.mockResolvedValueOnce({ id: 'role-1' }).mockResolvedValueOnce({
        id: 'role-1',
        rolePermissions: [{ permission: permissionRow }],
      });
      prisma.client.permission.findMany.mockResolvedValue([{ id: 'perm-1' }]);

      const result = await service.assignPermissions('role-1', { permissionIds: ['perm-1'] });

      expect(prisma.client.rolePermission.updateMany).toHaveBeenCalledWith({
        where: { roleId: 'role-1', permissionId: { notIn: ['perm-1'] }, deletedAt: null },
        data: { deletedAt: expect.any(Date) as unknown },
      });
      expect(prisma.base.rolePermission.upsert).toHaveBeenCalledWith({
        where: { roleId_permissionId: { roleId: 'role-1', permissionId: 'perm-1' } },
        create: { roleId: 'role-1', permissionId: 'perm-1' },
        update: { deletedAt: null },
      });
      expect(result.permissions).toHaveLength(1);
      expect(result.permissions[0]?.slug).toBe('users.read');
    });
  });
});

function roleRow(status = true) {
  return {
    id: 'role-1',
    name: 'Support',
    slug: 'support',
    status,
    description: null,
    deletedAt: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
}
