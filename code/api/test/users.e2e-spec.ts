import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { ERROR_CODES } from '@common/constants/error-codes';
import { SUPER_ADMIN_ROLE_SLUG, USER_ROLE_SLUG } from '@common/constants/rbac.constants';
import { UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import {
  bearer,
  createTestUser,
  ensureRbac,
  generateNationalCode,
  generatePhone,
  signAccessToken,
} from './fixtures/auth.helper';
import { PNG_BUFFER } from './fixtures/file.helper';

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

interface UserResponse {
  id: string;
  firstName: string;
  lastName: string;
  nationalCode: string;
  phone: string;
  status: UserStatus;
  roles: Array<{ id: string; slug: string; name: string }>;
  avatar: { id: string; url: string } | null;
  deletedAt: string | null;
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

describeWithDatabase('Users module (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let userRoleId: string;
  let createdUser: UserResponse;
  let createdPhone: string;
  let createdNationalCode: string;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);

    const admin = await createTestUser(prisma, { roleSlug: SUPER_ADMIN_ROLE_SLUG });
    adminToken = await signAccessToken(app, admin.id);

    const role = await prisma.base.role.findUniqueOrThrow({
      where: { slug: USER_ROLE_SLUG },
      select: { id: true },
    });
    userRoleId = role.id;
  });

  afterAll(async () => {
    await app.close();
  });

  function server(): Server {
    return app.getHttpServer() as Server;
  }

  it('creates a user with multipart fields and masks sensitive identifiers', async () => {
    createdNationalCode = generateNationalCode();
    createdPhone = generatePhone();

    const response = await request(server())
      .post('/api/v1/admin/users')
      .set(bearer(adminToken))
      .field('firstName', 'علی')
      .field('lastName', 'رضایی')
      .field('nationalCode', createdNationalCode)
      .field('phone', createdPhone)
      .field('roleId', userRoleId)
      .expect(201);

    const body = response.body as Envelope<UserResponse>;
    createdUser = body.data;

    expect(body.success).toBe(true);
    expect(createdUser.phone).toBe(`${createdPhone.slice(0, 4)}***${createdPhone.slice(-4)}`);
    expect(createdUser.nationalCode).toBe(
      `${createdNationalCode.slice(0, 3)}***${createdNationalCode.slice(-4)}`,
    );
    expect(createdUser.roles.map((role) => role.slug)).toEqual([USER_ROLE_SLUG]);
    expect(createdUser.deletedAt).toBeNull();
  });

  it('rejects a duplicate national code', async () => {
    const response = await request(server())
      .post('/api/v1/admin/users')
      .set(bearer(adminToken))
      .field('firstName', 'رضا')
      .field('lastName', 'کریمی')
      .field('nationalCode', createdNationalCode)
      .field('phone', generatePhone())
      .field('roleId', userRoleId)
      .expect(409);

    expect((response.body as { code: string }).code).toBe(ERROR_CODES.CONFLICT);
  });

  it('rejects an invalid national code before touching the database', async () => {
    const response = await request(server())
      .post('/api/v1/admin/users')
      .set(bearer(adminToken))
      .field('firstName', 'رضا')
      .field('lastName', 'کریمی')
      .field('nationalCode', '1234567890')
      .field('phone', generatePhone())
      .field('roleId', userRoleId)
      .expect(400);

    expect((response.body as { code: string }).code).toBe(ERROR_CODES.VALIDATION_ERROR);
  });

  it('lists users with search, pagination metadata and filters', async () => {
    const response = await request(server())
      .get('/api/v1/admin/users')
      .query({
        search: createdPhone,
        page: 1,
        limit: 5,
        status: UserStatus.ACTIVE,
        sortBy: 'firstName',
        sortOrder: 'asc',
      })
      .set(bearer(adminToken))
      .expect(200);

    const body = response.body as Envelope<{ items: UserResponse[]; meta: Record<string, number> }>;
    expect(body.data.items.some((item) => item.id === createdUser.id)).toBe(true);
    expect(body.data.meta).toMatchObject({ page: 1, limit: 5 });
    expect(typeof body.data.meta.total).toBe('number');
  });

  it('returns a single user by id', async () => {
    const response = await request(server())
      .get(`/api/v1/admin/users/${createdUser.id}`)
      .set(bearer(adminToken))
      .expect(200);

    expect((response.body as Envelope<UserResponse>).data.id).toBe(createdUser.id);
  });

  it('patches only allow-listed fields', async () => {
    const response = await request(server())
      .patch(`/api/v1/admin/users/${createdUser.id}`)
      .set(bearer(adminToken))
      .send({ firstName: 'حسن' })
      .expect(200);

    expect((response.body as Envelope<UserResponse>).data.firstName).toBe('حسن');
  });

  it('rejects status changes through the generic PATCH route', async () => {
    const response = await request(server())
      .patch(`/api/v1/admin/users/${createdUser.id}`)
      .set(bearer(adminToken))
      .send({ status: UserStatus.INACTIVE })
      .expect(400);

    expect((response.body as { code: string }).code).toBe(ERROR_CODES.VALIDATION_ERROR);
  });

  it('revokes sessions and refresh tokens when the user is deactivated', async () => {
    const token = await signAccessToken(app, createdUser.id);
    const session = await prisma.base.session.create({
      data: { userId: createdUser.id, userAgent: 'e2e', ipAddress: '127.0.0.1' },
      select: { id: true },
    });
    const refreshToken = await prisma.base.refreshToken.create({
      data: {
        userId: createdUser.id,
        sessionId: session.id,
        familyId: randomUUID(),
        tokenHash: randomUUID(),
        expiresAt: new Date(Date.now() + 86_400_000),
      },
      select: { id: true },
    });

    await request(server())
      .patch(`/api/v1/admin/users/${createdUser.id}/status`)
      .set(bearer(adminToken))
      .send({ status: UserStatus.INACTIVE })
      .expect(200);

    const storedSession = await prisma.base.session.findUniqueOrThrow({
      where: { id: session.id },
    });
    const storedToken = await prisma.base.refreshToken.findUniqueOrThrow({
      where: { id: refreshToken.id },
    });

    expect(storedSession.revokedAt).not.toBeNull();
    expect(storedToken.revokedAt).not.toBeNull();

    await request(server()).get(`/api/v1/admin/users/${createdUser.id}`).set(bearer(token)).expect(401);

    await request(server())
      .patch(`/api/v1/admin/users/${createdUser.id}/status`)
      .set(bearer(adminToken))
      .send({ status: UserStatus.ACTIVE })
      .expect(200);
  });

  it('soft deletes a user, hides it from reads and rejects its token', async () => {
    const token = await signAccessToken(app, createdUser.id);
    await request(server())
      .delete(`/api/v1/admin/users/${createdUser.id}`)
      .set(bearer(adminToken))
      .expect(200);

    await request(server())
      .get(`/api/v1/admin/users/${createdUser.id}`)
      .set(bearer(adminToken))
      .expect(404);

    await request(server()).get(`/api/v1/admin/users/${createdUser.id}`).set(bearer(token)).expect(401);
  });

  it('restores the soft-deleted user and rejects restoring twice', async () => {
    const restored = await request(server())
      .post(`/api/v1/admin/users/${createdUser.id}/restore`)
      .set(bearer(adminToken))
      .expect(200);

    expect((restored.body as Envelope<UserResponse>).data.deletedAt).toBeNull();

    const response = await request(server())
      .post(`/api/v1/admin/users/${createdUser.id}/restore`)
      .set(bearer(adminToken))
      .expect(400);

    expect((response.body as { code: string }).code).toBe(ERROR_CODES.BAD_REQUEST);
  });

  it('creates a user with an avatar and links the file to the owner', async () => {
    const response = await request(server())
      .post('/api/v1/admin/users')
      .set(bearer(adminToken))
      .field('firstName', 'سارا')
      .field('lastName', 'محمدی')
      .field('nationalCode', generateNationalCode())
      .field('phone', generatePhone())
      .field('roleId', userRoleId)
      .attach('avatar', PNG_BUFFER, { filename: 'avatar.png', contentType: 'image/png' })
      .expect(201);

    const user = (response.body as Envelope<UserResponse>).data;
    expect(user.avatar).not.toBeNull();

    const storedFile = await prisma.base.file.findUniqueOrThrow({
      where: { id: user.avatar!.id },
    });
    expect(storedFile.ownerId).toBe(user.id);

    const token = await signAccessToken(app, user.id);
    await request(server())
      .get(`/api/v1/admin/files/private/${user.avatar!.id}`)
      .set(bearer(token))
      .expect(200);
  });
});
