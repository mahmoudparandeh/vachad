import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { FileVisibility, UserStatus } from '@/generated/prisma/enums';
import type { PrismaService } from '@/prisma/prisma.service';
import type { FilesService } from '@modules/files/files.service';
import type { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import { UsersService } from './users.service';
import type { PersonService } from '@modules/persons/person.service';

interface PrismaMock {
  client: {
    user: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock; updateMany: jest.Mock };
    role: { findUnique: jest.Mock };
    session: { updateMany: jest.Mock };
    refreshToken: { updateMany: jest.Mock };
    otpVerification: { updateMany: jest.Mock };
    authChallenge: { updateMany: jest.Mock };
    userRole: { findFirst: jest.Mock; count: jest.Mock };
  };
  base: {
    $transaction: jest.Mock;
    user: { findFirst: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
    role: { findUnique: jest.Mock };
    file: { update: jest.Mock; findUnique: jest.Mock; delete: jest.Mock };
  };
}

interface Harness {
  service: UsersService;
  prisma: PrismaMock;
  password: { minimumLength: number; hash: jest.Mock; verify: jest.Mock };
  files: {
    persist: jest.Mock;
    compensateUpload: jest.Mock;
    toResponse: jest.Mock;
  };
  persons: { findOrCreateIn: jest.Mock; requireActive: jest.Mock; updateIn: jest.Mock };
}

const role = { id: 'role-user', name: 'کاربر', slug: 'user' };

function userRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'user-1',
    firstName: 'علی',
    lastName: 'رضایی',
    nationalCode: '0012345679',
    phone: '09121234567',
    password: null,
    status: UserStatus.ACTIVE,
    avatarFileId: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    roles: [{ roleId: role.id, deletedAt: null, role }],
    avatarFile: null,
    personId: 'person-1',
    person: {
      id: 'person-1',
      firstName: 'O1U,UO',
      lastName: 'O�O�',
      nationalCode: '0012345679',
      phone: '09121234567',
      deletedAt: null,
    },
    ...overrides,
  };
}

function createHarness(): Harness {
  const prisma: PrismaMock = {
    client: {
      user: { findUnique: jest.fn(), create: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
      role: { findUnique: jest.fn().mockResolvedValue({ id: 'role-user' }) },
      session: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      refreshToken: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      otpVerification: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      authChallenge: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      userRole: {
        findFirst: jest.fn().mockResolvedValue(null),
        count: jest.fn().mockResolvedValue(0),
      },
    },
    base: {
      $transaction: jest.fn(),
      user: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      role: { findUnique: jest.fn().mockResolvedValue({ id: 'role-user', deletedAt: null }) },
      file: { update: jest.fn(), findUnique: jest.fn(), delete: jest.fn() },
    },
  };

  const password = {
    minimumLength: 8,
    hash: jest.fn().mockResolvedValue('hashed-password'),
    verify: jest.fn(),
  };
  const files = {
    persist: jest.fn(),
    compensateUpload: jest.fn(),
    toResponse: jest.fn().mockReturnValue({ url: 'http://localhost/api/v1/admin/files/private/file-1' }),
  };

  prisma.base.user.findUnique = prisma.client.user.findUnique;
  prisma.base.user.update = prisma.client.user.update;
  prisma.base.role.findUnique = prisma.client.role.findUnique;
  prisma.base.$transaction.mockImplementation((callback: (tx: unknown) => unknown) =>
    callback({
      ...prisma.client,
      $queryRaw: jest.fn(),
      user: { ...prisma.client.user, findFirst: prisma.base.user.findFirst },
      file: prisma.base.file,
    }),
  );
  const persons = {
    findOrCreateIn: jest.fn().mockResolvedValue({ id: 'person-1' }),
    requireActive: jest.fn(),
    updateIn: jest.fn(),
  };
  return {
    service: new UsersService(
      prisma as unknown as PrismaService,
      files as unknown as FilesService,
      { getPermissionSlugs: jest.fn() } as unknown as PermissionResolver,
      persons as unknown as PersonService,
    ),
    prisma,
    password,
    files,
    persons,
  };
}

const createDto = {
  firstName: 'علی',
  lastName: 'رضایی',
  nationalCode: '0012345679',
  phone: '09121234567',
  roleId: 'role-user',
};

describe('UsersService', () => {
  it('refuses removing the final usable active super-admin assignment', async () => {
    const { service, prisma } = createHarness();
    prisma.client.user.findUnique.mockResolvedValue(userRow());
    prisma.client.userRole.findFirst.mockResolvedValue({ roleId: 'super-role' });
    await expect(service.update('user-1', { roleIds: [] })).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.client.user.update).not.toHaveBeenCalled();
    expect(prisma.client.userRole.count).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          user: { status: 'ACTIVE', deletedAt: null, person: { deletedAt: null } },
        }) as unknown,
      }),
    );
  });
  describe('create', () => {
    it('creates a user, normalises the identifiers and masks the response', async () => {
      const { service, prisma, persons } = createHarness();
      prisma.client.user.create.mockResolvedValue(userRow());

      const result = await service.create({
        ...createDto,
        nationalCode: '۰۰۱۲۳۴۵۶۷۹',
        phone: '+989121234567',
      });

      const expectedData: unknown = expect.objectContaining({
        personId: 'person-1',
        roles: { create: [{ roleId: 'role-user' }] },
        status: UserStatus.ACTIVE,
      });
      expect(prisma.client.user.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expectedData }),
      );
      expect(persons.findOrCreateIn).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ nationalCode: '0012345679', phone: '09121234567' }),
      );
      expect(result.nationalCode).toBe('001***5679');
      expect(result.phone).toBe('0912***4567');
      expect(result.roles).toEqual([role]);
    });

    it('rejects a duplicate national code', async () => {
      const { service, prisma } = createHarness();
      prisma.client.user.findUnique.mockResolvedValue({ id: 'existing-admin' });

      const error: unknown = await service.create(createDto).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ConflictException);
    });

    it('rejects a duplicate phone number', async () => {
      const { service, persons } = createHarness();
      persons.findOrCreateIn.mockRejectedValue(new ConflictException());

      const error: unknown = await service.create(createDto).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ConflictException);
    });

    it('rejects a role that does not exist', async () => {
      const { service, prisma } = createHarness();
      prisma.client.role.findUnique.mockResolvedValue(null);

      const error: unknown = await service.create(createDto).catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BadRequestException);
    });

    it('creates users without a password', async () => {
      const { service, prisma } = createHarness();
      prisma.client.user.create.mockResolvedValue(userRow());
      await service.create(createDto);
      expect(prisma.client.user.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ password: null }) as unknown }),
      );
    });

    it('stores the avatar, then assigns it to the new user', async () => {
      const { service, prisma, files } = createHarness();
      const avatar = {
        id: 'file-1',
        originalName: 'avatar.png',
        filename: 'file-1.png',
        mimeType: 'image/png',
        extension: 'png',
        size: 10n,
        storagePath: 'private/file-1.png',
        visibility: FileVisibility.PRIVATE,
        ownerId: null,
        deletedAt: null,
        createdAt: new Date(),
      };
      files.persist.mockResolvedValue(avatar);
      prisma.client.user.create.mockResolvedValue(
        userRow({ avatarFileId: 'file-1', avatarFile: avatar }),
      );

      const result = await service.create(createDto, {
        originalname: 'avatar.png',
        mimetype: 'image/png',
      } as Express.Multer.File);

      expect(files.persist).toHaveBeenCalledWith(expect.anything(), null, FileVisibility.PRIVATE);
      expect(prisma.base.file.update).toHaveBeenCalledWith({
        where: { id: 'file-1' },
        data: { ownerId: 'user-1' },
      });
      expect(result.avatar).toMatchObject({ id: 'file-1', mimeType: 'image/png' });
    });

    it('compensates by purging the avatar when user creation fails', async () => {
      const { service, prisma, files } = createHarness();
      files.persist.mockResolvedValue({
        id: 'file-1',
        storagePath: 'private/file-1.png',
        ownerId: null,
      });
      prisma.client.user.create.mockRejectedValue(new Error('db down'));

      await expect(
        service.create(createDto, {
          originalname: 'avatar.png',
          mimetype: 'image/png',
        } as Express.Multer.File),
      ).rejects.toThrow('db down');
      expect(files.compensateUpload).toHaveBeenCalledWith('file-1');
    });
  });

  describe('changeStatus', () => {
    it('rejects a no-op status change', async () => {
      const { service, prisma } = createHarness();
      prisma.client.user.findUnique.mockResolvedValue({ id: 'user-1', status: UserStatus.ACTIVE });

      const error: unknown = await service
        .changeStatus('user-1', { status: UserStatus.ACTIVE })
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BadRequestException);
    });

    it('revokes sessions and refresh tokens when deactivated', async () => {
      const { service, prisma } = createHarness();
      prisma.client.user.findUnique.mockResolvedValue({ id: 'user-1', status: UserStatus.ACTIVE });
      prisma.client.user.update.mockResolvedValue(userRow({ status: UserStatus.INACTIVE }));

      const result = await service.changeStatus('user-1', { status: UserStatus.INACTIVE });

      expect(result.status).toBe(UserStatus.INACTIVE);

      const anyDate: unknown = expect.any(Date);
      expect(prisma.client.session.updateMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', websiteUserId: null, revokedAt: null },
        data: { revokedAt: anyDate },
      });
      expect(prisma.client.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', websiteUserId: null, revokedAt: null },
        data: { revokedAt: anyDate },
      });
    });

    it('returns 404 for an unknown user', async () => {
      const { service, prisma } = createHarness();
      prisma.client.user.findUnique.mockResolvedValue(null);

      const error: unknown = await service
        .changeStatus('missing', { status: UserStatus.INACTIVE })
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(NotFoundException);
    });
  });

  describe('restore', () => {
    it('rejects restoring a user that is not deleted', async () => {
      const { service, prisma } = createHarness();
      prisma.base.user.findUnique.mockResolvedValue(userRow());

      const error: unknown = await service.restore('user-1').catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BadRequestException);
    });

    it('checks that the role still exists before restoring', async () => {
      const { service, prisma } = createHarness();
      prisma.base.user.findUnique.mockResolvedValue(
        userRow({ deletedAt: new Date('2026-01-02T00:00:00.000Z') }),
      );
      prisma.base.role.findUnique.mockResolvedValue(null);

      const error: unknown = await service.restore('user-1').catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BadRequestException);
    });

    it('clears deletedAt when the role and unique values are still valid', async () => {
      const { service, prisma } = createHarness();
      prisma.base.user.findUnique.mockResolvedValue(
        userRow({ deletedAt: new Date('2026-01-02T00:00:00.000Z') }),
      );
      prisma.base.user.update.mockResolvedValue(userRow());

      const result = await service.restore('user-1');

      expect(prisma.base.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'user-1' }, data: { deletedAt: null } }),
      );
      expect(result.deletedAt).toBeNull();
    });
  });
});
