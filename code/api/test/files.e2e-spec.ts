import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { ERROR_CODES } from '@common/constants/error-codes';
import { SUPER_ADMIN_ROLE_SLUG, USER_ROLE_SLUG } from '@common/constants/rbac.constants';
import { FileVisibility } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import {
  STORAGE_PROVIDER,
  type StorageProvider,
} from '@modules/files/storage/storage-provider.interface';
import { createTestApp } from './create-test-app';
import { bearer, createTestUser, ensureRbac, signAccessToken } from './fixtures/auth.helper';
import { createPngBuffer, PNG_BUFFER, TEXT_BUFFER } from './fixtures/file.helper';

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

interface FileResponse {
  id: string;
  originalName: string;
  filename: string;
  mimeType: string;
  extension: string;
  size: number;
  visibility: FileVisibility;
  ownerId: string | null;
  url: string;
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

describeWithDatabase('Files module (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let storage: StorageProvider;
  let adminToken: string;
  let ownerToken: string;
  let strangerToken: string;
  let ownerId: string;
  let privateFile: FileResponse;
  let publicFile: FileResponse;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    storage = app.get<StorageProvider>(STORAGE_PROVIDER);
    await ensureRbac(prisma);

    const admin = await createTestUser(prisma, { roleSlug: SUPER_ADMIN_ROLE_SLUG });
    adminToken = await signAccessToken(app, admin.id);

    const owner = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    ownerId = owner.id;
    ownerToken = await signAccessToken(app, owner.id);

    const stranger = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    strangerToken = await signAccessToken(app, stranger.id);
  });

  afterAll(async () => {
    await app.close();
  });

  function server(): Server {
    return app.getHttpServer() as Server;
  }

  it('uploads a private file owned by the caller', async () => {
    const response = await request(server())
      .post('/api/v1/admin/files')
      .set(bearer(ownerToken))
      .attach('file', PNG_BUFFER, { filename: 'avatar.png', contentType: 'image/png' })
      .field('visibility', FileVisibility.PRIVATE)
      .expect(201);

    privateFile = (response.body as Envelope<FileResponse>).data;

    expect(privateFile).toMatchObject({
      mimeType: 'image/png',
      extension: 'png',
      visibility: FileVisibility.PRIVATE,
      ownerId,
    });
    expect(privateFile.filename).not.toContain('avatar');
    expect(privateFile.size).toBe(PNG_BUFFER.length);
  });

  it('serves a private file to its owner', async () => {
    const response = await request(server())
      .get(`/api/v1/admin/files/private/${privateFile.id}`)
      .set(bearer(ownerToken))
      .expect(200);

    expect(response.headers['content-type']).toContain('image/png');
    expect(response.headers['cache-control']).toContain('no-store');
    expect((response.body as Buffer).length).toBe(PNG_BUFFER.length);
  });

  it('denies a regular user reading someone else private file', async () => {
    const response = await request(server())
      .get(`/api/v1/admin/files/private/${privateFile.id}`)
      .set(bearer(strangerToken))
      .expect(403);

    expect((response.body as { code: string }).code).toBe(ERROR_CODES.FORBIDDEN);
  });

  it('lets an administrator with files.read read any private file', async () => {
    await request(server())
      .get(`/api/v1/admin/files/private/${privateFile.id}`)
      .set(bearer(adminToken))
      .expect(200);
  });

  it('uploads a public file that is served without authentication', async () => {
    const response = await request(server())
      .post('/api/v1/admin/files')
      .set(bearer(ownerToken))
      .attach('file', PNG_BUFFER, { filename: 'logo.png', contentType: 'image/png' })
      .field('visibility', FileVisibility.PUBLIC)
      .expect(201);

    publicFile = (response.body as Envelope<FileResponse>).data;
    expect(publicFile.visibility).toBe(FileVisibility.PUBLIC);
    expect(publicFile.url).toContain(`/api/v1/files/public/${publicFile.filename}`);

    await request(server()).get(`/api/v1/files/public/${publicFile.filename}`).expect(200);
    // The old static mount must be gone: the controller is the only way in.
    await request(server()).get(`/static/${publicFile.filename}`).expect(404);
  });

  it('rejects an invalid public filename without touching the database', async () => {
    await request(server()).get('/api/v1/files/public/bad%20name.png').expect(404);
    await request(server()).get('/api/v1/files/public/file..png').expect(404);
  });

  it('rejects a file with a disallowed extension', async () => {
    const response = await request(server())
      .post('/api/v1/admin/files')
      .set(bearer(ownerToken))
      .attach('file', TEXT_BUFFER, { filename: 'notes.txt', contentType: 'text/plain' })
      .expect(400);

    expect((response.body as { code: string }).code).toBe(ERROR_CODES.BAD_REQUEST);
  });

  it('rejects content that does not match the declared image type', async () => {
    await request(server())
      .post('/api/v1/admin/files')
      .set(bearer(ownerToken))
      .attach('file', TEXT_BUFFER, { filename: 'fake.png', contentType: 'image/png' })
      .expect(400);
  });

  it('rejects a request without a file', async () => {
    const response = await request(server())
      .post('/api/v1/admin/files')
      .set(bearer(ownerToken))
      .expect(400);

    expect((response.body as { message: string }).message).toBe('فایل ارسالی الزامی است.');
  });

  it('rejects a file larger than UPLOAD_MAX_FILE_SIZE', async () => {
    await request(server())
      .post('/api/v1/admin/files')
      .set(bearer(ownerToken))
      .attach('file', createPngBuffer(2 * 1024 * 1024), {
        filename: 'huge.png',
        contentType: 'image/png',
      })
      .expect(413);
  });

  it('denies deletion to a regular user', async () => {
    await request(server())
      .delete(`/api/v1/admin/files/${privateFile.id}`)
      .set(bearer(ownerToken))
      .expect(403);
  });

  it('soft deletes a public file, keeps its bytes and revokes both endpoints', async () => {
    const row = await prisma.base.file.findUnique({
      where: { id: publicFile.id },
      select: { storagePath: true },
    });
    expect(row).not.toBeNull();

    await request(server())
      .delete(`/api/v1/admin/files/${publicFile.id}`)
      .set(bearer(adminToken))
      .expect(200);

    const deleted = await prisma.base.file.findUnique({
      where: { id: publicFile.id },
      select: { deletedAt: true },
    });
    expect(deleted?.deletedAt).not.toBeNull();

    // Ordinary deletion must not touch the bytes.
    await expect(storage.exists((row as { storagePath: string }).storagePath)).resolves.toBe(true);

    await request(server()).get(`/api/v1/files/public/${publicFile.filename}`).expect(404);
    await request(server())
      .get(`/api/v1/admin/files/private/${publicFile.id}`)
      .set(bearer(adminToken))
      .expect(404);
  });

  it('does not expose a physical purge route', async () => {
    const row = await prisma.base.file.findUnique({
      where: { id: publicFile.id },
      select: { storagePath: true },
    });

    await request(server())
      .delete(`/api/v1/admin/files/${publicFile.id}/purge`)
      .set(bearer(adminToken))
      .expect(404);

    await expect(storage.exists((row as { storagePath: string }).storagePath)).resolves.toBe(true);
    await expect(
      prisma.base.file.findUnique({ where: { id: publicFile.id } }),
    ).resolves.toMatchObject({ id: publicFile.id });
  });
});
