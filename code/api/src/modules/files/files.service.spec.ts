import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';

import type { AppConfig } from '@config/configuration';
import { FileVisibility, UserStatus } from '@/generated/prisma/enums';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { SUPER_ADMIN_ROLE_SLUG } from '@common/constants/rbac.constants';
import type { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import type { PrismaService } from '@/prisma/prisma.service';
import type { FileValidationService } from './file-validation.service';
import { FilesService, type FileLike } from './files.service';

const appConfig = {
  url: 'http://localhost:3000',
  apiPrefix: 'api/v1',
} as AppConfig;

const fileRow: FileLike = {
  id: 'file-1',
  originalName: 'avatar.png',
  filename: 'file-1.png',
  mimeType: 'image/png',
  extension: 'png',
  size: 123n,
  storagePath: 'private/file-1.png',
  visibility: FileVisibility.PRIVATE,
  ownerId: 'owner-1',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

const owner: AuthenticatedUser = {
  accountType: 'ADMIN',
  personId: 'person-owner',
  sessionId: 'session-owner',
  id: 'owner-1',
  roleId: 'role-user',
  roleSlug: 'user',
  status: UserStatus.ACTIVE,
};

const stranger: AuthenticatedUser = {
  accountType: 'ADMIN',
  personId: 'person-other',
  sessionId: 'session-other',
  id: 'other-1',
  roleId: 'role-user',
  roleSlug: 'user',
  status: UserStatus.ACTIVE,
};

interface Harness {
  service: FilesService;
  prisma: {
    client: {
      file: { findFirst: jest.Mock; findUnique: jest.Mock; create: jest.Mock; delete: jest.Mock };
    };
    base: { file: { findUnique: jest.Mock; delete: jest.Mock } };
  };
  validation: { validate: jest.Mock };
  resolver: { hasPermission: jest.Mock };
  storage: {
    save: jest.Mock;
    read: jest.Mock;
    remove: jest.Mock;
    exists: jest.Mock;
  };
}

function createHarness(): Harness {
  const prisma = {
    client: {
      file: {
        findFirst: jest.fn().mockResolvedValue(fileRow),
        findUnique: jest.fn().mockResolvedValue(fileRow),
        create: jest.fn(),
        delete: jest.fn(),
      },
    },
    base: { file: { findUnique: jest.fn(), delete: jest.fn() } },
  };
  const validation = { validate: jest.fn() };
  const resolver = { hasPermission: jest.fn().mockResolvedValue(false) };
  const storage = {
    save: jest.fn(),
    read: jest.fn().mockResolvedValue(Buffer.from('bytes')),
    remove: jest.fn(),
    exists: jest.fn(),
  };
  const config = {
    getOrThrow: jest.fn(() => appConfig),
  } as unknown as ConfigService;

  const service = new FilesService(
    prisma as unknown as PrismaService,
    config,
    validation as unknown as FileValidationService,
    resolver as unknown as PermissionResolver,
    storage,
  );

  return { service, prisma, validation, resolver, storage };
}

describe('FilesService', () => {
  it('builds a public URL from the controller route', () => {
    const { service } = createHarness();

    const response = service.toResponse({ ...fileRow, visibility: FileVisibility.PUBLIC });

    expect(response.url).toBe('http://localhost:3000/api/v1/files/public/file-1.png');
    expect(response.size).toBe(123);
    expect(response.ownerId).toBe('owner-1');
  });

  it('builds a private URL that points to the authenticated endpoint', () => {
    const { service } = createHarness();

    expect(service.toResponse(fileRow).url).toBe(
      'http://localhost:3000/api/v1/admin/files/private/file-1',
    );
  });

  it('serializes a legacy BigInt size without precision loss', () => {
    const { service } = createHarness();
    expect(service.toResponse({ ...fileRow, size: 9007199254740993n }).size).toBe(
      '9007199254740993',
    );
  });

  it('lets the owner read a private file', async () => {
    const { service, resolver } = createHarness();

    const result = await service.getPrivateFile('file-1', owner);

    expect(result.buffer.toString()).toBe('bytes');
    expect(resolver.hasPermission).not.toHaveBeenCalled();
  });

  it('lets a user with files.read read someone else file', async () => {
    const { service, resolver } = createHarness();
    resolver.hasPermission.mockResolvedValue(true);

    await expect(service.getPrivateFile('file-1', stranger)).resolves.toMatchObject({
      file: { id: 'file-1' },
    });
    expect(resolver.hasPermission).toHaveBeenCalledWith('role-user', 'files.read');
  });

  it('denies a stranger who lacks files.read', async () => {
    const { service } = createHarness();

    await expect(service.getPrivateFile('file-1', stranger)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('lets SUPER_ADMIN read any private file', async () => {
    const { service, resolver } = createHarness();
    resolver.hasPermission.mockResolvedValue(true);

    await expect(
      service.getPrivateFile('file-1', { ...stranger, roleSlug: SUPER_ADMIN_ROLE_SLUG }),
    ).resolves.toMatchObject({ file: { id: 'file-1' } });
    expect(resolver.hasPermission).toHaveBeenCalled();
  });

  it('hides private files from the public endpoint', async () => {
    const { service } = createHarness();

    await expect(service.getPublicFileByFilename('file-1.png')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('returns 404 for an unknown or soft-deleted file', async () => {
    const { service, prisma } = createHarness();
    prisma.client.file.findFirst.mockResolvedValue(null);

    await expect(service.getPublicFileByFilename('missing.png')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rejects a public filename containing a path separator or traversal', async () => {
    const { service, prisma } = createHarness();

    for (const filename of ['../secret.png', 'public/file.png', 'file\\x.png', 'a\0.png']) {
      await expect(service.getPublicFileByFilename(filename)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    }
    expect(prisma.client.file.findFirst).not.toHaveBeenCalled();
  });

  it('does not remove stored bytes when a file is soft deleted', async () => {
    const { service, prisma, storage } = createHarness();

    await service.remove('file-1');

    expect(prisma.client.file.delete).toHaveBeenCalledWith({ where: { id: 'file-1' } });
    expect(storage.remove).not.toHaveBeenCalled();
  });

  it('compensates stored bytes after a failed enclosing operation', async () => {
    const { service, prisma, storage } = createHarness();
    prisma.base.file.findUnique.mockResolvedValue(fileRow);

    await service.compensateUpload('file-1');

    expect(storage.remove).toHaveBeenCalledWith('private/file-1.png');
    expect(prisma.base.file.delete).toHaveBeenCalledWith({ where: { id: 'file-1' } });
  });

  it('removes stored bytes when the database insert fails', async () => {
    const { service, prisma, storage, validation } = createHarness();
    validation.validate.mockResolvedValue({ mimeType: 'image/png', extension: 'png' });
    storage.save.mockResolvedValue({ storagePath: 'private/new.png' });
    prisma.client.file.create.mockRejectedValue(new Error('db down'));

    const file = {
      originalname: 'new.png',
      buffer: Buffer.from('x'),
      size: 1,
    } as Express.Multer.File;

    await expect(service.persist(file, 'owner-1', FileVisibility.PRIVATE)).rejects.toThrow(
      'db down',
    );
    expect(storage.remove).toHaveBeenCalledWith('private/new.png');
  });
});
