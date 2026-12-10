import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import {
  ADMIN_ROLE_SLUG,
  PERMISSIONS,
  SUPER_ADMIN_ROLE_SLUG,
  USER_ROLE_SLUG,
} from '@common/constants/rbac.constants';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import {
  bearer,
  createCustomRole,
  createTestUser,
  ensureRbac,
  generateNationalCode,
  generatePhone,
  signAccessToken,
} from './fixtures/auth.helper';
import { PNG_BUFFER } from './fixtures/file.helper';
import {
  STORAGE_PROVIDER,
  type StorageProvider,
} from '@modules/files/storage/storage-provider.interface';

describe('Phase 2 security boundaries (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let roleId: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);
    const admin = await createTestUser(prisma, { roleSlug: SUPER_ADMIN_ROLE_SLUG });
    token = await signAccessToken(app, admin.id);
    const role = await prisma.base.role.findUniqueOrThrow({ where: { slug: USER_ROLE_SLUG } });
    roleId = role.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects password in administrative user creation', async () => {
    await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/users')
      .set(bearer(token))
      .send({
        firstName: 'کاربر',
        lastName: 'آزمایشی',
        nationalCode: generateNationalCode(),
        phone: generatePhone(),
        roleId,
        password: 'Forbidden-admin-password',
      })
      .expect(400);
  });

  it('requires restore permission for either deleted list mode', async () => {
    const role = await createCustomRole(prisma, [PERMISSIONS.USERS_READ]);
    const reader = await createTestUser(prisma, { roleSlug: role.slug });
    const readerToken = await signAccessToken(app, reader.id);
    await request(app.getHttpServer() as Server)
      .get('/api/v1/admin/users?deleted=include')
      .set(bearer(readerToken))
      .expect(403);
    await request(app.getHttpServer() as Server)
      .get('/api/v1/admin/users?deleted=only')
      .set(bearer(readerToken))
      .expect(403);
  });

  it('has no physical purge endpoint', async () => {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    await request(app.getHttpServer() as Server)
      .delete(`/api/v1/admin/files/${user.id}/purge`)
      .set(bearer(token))
      .expect(404);
  });

  it('identifies a passwordless user without returning identity data', async () => {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/auth/identify')
      .send({ nationalCode: user.nationalCode })
      .expect(200);
    expect(response.body as unknown).toMatchObject({
      success: true,
      data: { flow: 'CONTINUE', methods: ['PASSWORD', 'OTP'] },
    });
    expect(JSON.stringify(response.body)).not.toContain(user.phone);
    expect(JSON.stringify(response.body)).not.toContain(user.nationalCode);
  });

  it('replaces and removes an avatar while keeping previous bytes', async () => {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    const first = await request(app.getHttpServer() as Server)
      .patch(`/api/v1/admin/users/${user.id}`)
      .set(bearer(token))
      .attach('avatar', PNG_BUFFER, { filename: 'avatar.png', contentType: 'image/png' })
      .expect(200);
    const avatarId = (first.body as { data: { avatar: { id: string }; hasPassword: boolean } }).data
      .avatar.id;
    const original = await prisma.base.file.findUniqueOrThrow({ where: { id: avatarId } });
    await request(app.getHttpServer() as Server)
      .patch(`/api/v1/admin/users/${user.id}`)
      .set(bearer(token))
      .send({ removeAvatar: true })
      .expect(200);
    const current = await prisma.base.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(current.avatarFileId).toBeNull();
    expect(await app.get<StorageProvider>(STORAGE_PROVIDER).exists(original.storagePath)).toBe(
      true,
    );
  });

  it('limits repeated auth requests by normalized identifier', async () => {
    const nationalCode = generateNationalCode();
    const replies = await Promise.all(
      Array.from({ length: 11 }, () =>
        request(app.getHttpServer() as Server)
          .post('/api/v1/admin/auth/identify')
          .send({ nationalCode }),
      ),
    );
    expect(replies.map((reply) => reply.status)).toContain(429);
  });

  it('prevents an administrator from granting a role with permissions they do not hold', async () => {
    const actor = await createTestUser(prisma, { roleSlug: ADMIN_ROLE_SLUG });
    const adminAccess = await signAccessToken(app, actor.id);
    const superRole = await prisma.base.role.findUniqueOrThrow({
      where: { slug: SUPER_ADMIN_ROLE_SLUG },
    });
    await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/users')
      .set(bearer(adminAccess))
      .field('firstName', 'کاربر')
      .field('lastName', 'آزمایشی')
      .field('nationalCode', generateNationalCode())
      .field('phone', generatePhone())
      .field('roleId', superRole.id)
      .expect(403);
  });
});
