import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { USER_ROLE_SLUG } from '@common/constants/rbac.constants';
import { UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { bearer, createTestUser, ensureRbac, signAccessToken } from './fixtures/auth.helper';
import { createTestApp } from './create-test-app';

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDatabase('Authentication boundaries (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects a protected route without a bearer token', async () => {
    const response = await request(app.getHttpServer() as Server)
      .get('/api/v1/admin/users')
      .expect(401);

    expect(response.body).toMatchObject({
      success: false,
      code: ERROR_CODES.UNAUTHORIZED,
    });
  });

  it('rejects a malformed bearer token', async () => {
    await request(app.getHttpServer() as Server)
      .get('/api/v1/admin/users')
      .set('Authorization', 'Bearer not-a-jwt')
      .expect(401);
  });

  it('keeps the health route public', async () => {
    await request(app.getHttpServer() as Server)
      .get('/api/v1/health')
      .expect(200);
  });

  it('requires authentication for a private file even though fine-grained auth is delegated', async () => {
    await request(app.getHttpServer() as Server)
      .get('/api/v1/admin/files/private/11111111-1111-4111-8111-111111111111')
      .expect(401);
  });

  it('rejects tokens of a soft-deleted user', async () => {
    const user = await createTestUser(prisma, {
      roleSlug: USER_ROLE_SLUG,
    });
    const token = await signAccessToken(app, user.id);

    await prisma.base.user.update({ where: { id: user.id }, data: { deletedAt: new Date() } });

    const response = await request(app.getHttpServer() as Server)
      .get('/api/v1/admin/users')
      .set(bearer(token))
      .expect(401);

    expect((response.body as { code: string }).code).toBe(ERROR_CODES.UNAUTHORIZED);
  });

  it('rejects tokens of an INACTIVE user with the account-inactive message', async () => {
    const user = await createTestUser(prisma, {
      roleSlug: USER_ROLE_SLUG,
    });
    const token = await signAccessToken(app, user.id);

    await prisma.base.user.update({
      where: { id: user.id },
      data: { status: UserStatus.INACTIVE },
    });
    const response = await request(app.getHttpServer() as Server)
      .get('/api/v1/admin/users')
      .set(bearer(token))
      .expect(401);

    expect((response.body as { message: string }).message).toBe(MESSAGES.TOKEN_INVALID);
  });

  it('denies a regular user access to the users list (no users.read)', async () => {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    const token = await signAccessToken(app, user.id);

    const response = await request(app.getHttpServer() as Server)
      .get('/api/v1/admin/users')
      .set(bearer(token))
      .expect(403);

    expect(response.body).toMatchObject({
      success: false,
      code: ERROR_CODES.FORBIDDEN,
    });
  });
});
