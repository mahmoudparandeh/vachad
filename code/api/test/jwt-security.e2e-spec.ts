import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import request from 'supertest';

import {
  PERMISSIONS,
  SUPER_ADMIN_ROLE_SLUG,
  USER_ROLE_SLUG,
} from '@common/constants/rbac.constants';
import { PrismaService } from '@/prisma/prisma.service';
import { hashToken } from '@modules/auth/challenge.service';
import { createTestApp } from './create-test-app';
import {
  bearer,
  createCustomRole,
  createTestUser,
  ensureRbac,
  signAccessToken,
} from './fixtures/auth.helper';

describe('JWT signature, expiry and live database policy (e2e)', () => {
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
  function http() {
    return request(app.getHttpServer() as Server);
  }

  async function tokenFactory(type = 'access', options: JwtSignOptions = { expiresIn: 60 }) {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    const primary = await signAccessToken(app, user.id);
    const current = app
      .get(JwtService)
      .decode<{ sid: string; activeRoleId: string; roleContext: number }>(primary);
    const session = await prisma.base.session.findUniqueOrThrow({ where: { id: current.sid } });
    const jti = randomUUID();
    const identity = await prisma.base.user.findUniqueOrThrow({ where: { id: user.id } });
    const payload = {
      sub: user.id,
      personId: identity.personId,
      accountType: 'ADMIN',
      sid: session.id,
      jti,
      type,
      activeRoleId: current.activeRoleId,
      roleContext: current.roleContext,
    };
    const secret = app
      .get(ConfigService)
      .getOrThrow<string>(type === 'refresh' ? 'jwt.refreshSecret' : 'jwt.accessSecret');
    const token = await app.get(JwtService).signAsync(payload, { secret, ...options });
    return { user, session, jti, token };
  }

  it('rejects access tokens without an expiry even if signed by the access key', async () => {
    const { token } = await tokenFactory('access', { noTimestamp: true });
    await http().get('/api/v1/admin/auth/me').set(bearer(token)).expect(401);
  });

  it.each([
    ['wrong signature', { expiresIn: 60, secret: 'untrusted-fixture-signing-key' }],
    ['expired', { expiresIn: -1 }],
    ['wrong algorithm', { expiresIn: 60, algorithm: 'HS384' }],
  ] as const)('rejects an access token with %s', async (_name, options) => {
    const { token } = await tokenFactory('access', options);
    await http().get('/api/v1/admin/auth/me').set(bearer(token)).expect(401);
  });

  it('rejects a refresh token as an access token and an access token as refresh', async () => {
    const access = await tokenFactory();
    const refresh = await tokenFactory('refresh');
    await http().get('/api/v1/admin/auth/me').set(bearer(refresh.token)).expect(401);
    await http().post('/api/v1/admin/auth/refresh').send({ refreshToken: access.token }).expect(401);
  });

  it.each([
    ['without expiry', { noTimestamp: true }],
    ['expired', { expiresIn: -1 }],
    ['wrong signature', { expiresIn: 60, secret: 'untrusted-fixture-signing-key' }],
    ['wrong algorithm', { expiresIn: 60, algorithm: 'HS384' }],
  ] as const)(
    'rejects a refresh token %s even when its hash exists in the database',
    async (_name, options) => {
      const { user, session, jti, token } = await tokenFactory('refresh', options);
      await prisma.base.refreshToken.create({
        data: {
          id: jti,
          userId: user.id,
          sessionId: session.id,
          familyId: randomUUID(),
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + 60000),
        },
      });
      await http().post('/api/v1/admin/auth/refresh').send({ refreshToken: token }).expect(401);
    },
  );

  it('checks session revocation on the next protected request', async () => {
    const { token, session } = await tokenFactory();
    await http().get('/api/v1/admin/auth/me').set(bearer(token)).expect(200);
    await prisma.base.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    await http().get('/api/v1/admin/auth/me').set(bearer(token)).expect(401);
  });

  it('checks soft deletion of a session on the next protected request', async () => {
    const { token, session } = await tokenFactory();
    await prisma.base.session.update({
      where: { id: session.id },
      data: { deletedAt: new Date() },
    });
    await http().get('/api/v1/admin/auth/me').set(bearer(token)).expect(401);
  });

  it('does not use a newly assigned role until explicit switch and denies a deleted selected role', async () => {
    const { token, user } = await tokenFactory();
    const role = await createCustomRole(prisma, [PERMISSIONS.USERS_READ]);
    await prisma.base.userRole.create({ data: { userId: user.id, roleId: role.id } });
    await http().get('/api/v1/admin/users').set(bearer(token)).expect(403);
    const switched = await http()
      .post('/api/v1/admin/auth/switch-role')
      .set(bearer(token))
      .send({ roleId: role.id })
      .expect(200);
    const next = (switched.body as { data: { accessToken: string } }).data.accessToken;
    await http().get('/api/v1/admin/users').set(bearer(next)).expect(200);
    await prisma.base.role.update({ where: { id: role.id }, data: { deletedAt: new Date() } });
    await http().get('/api/v1/admin/users').set(bearer(next)).expect(401);
  });

  it('requires active database grants for SUPER_ADMIN too', async () => {
    const user = await createTestUser(prisma, { roleSlug: SUPER_ADMIN_ROLE_SLUG });
    const token = await signAccessToken(app, user.id);
    const permission = await prisma.base.permission.findUniqueOrThrow({
      where: { slug: PERMISSIONS.USERS_READ },
    });
    await prisma.base.rolePermission.update({
      where: { roleId_permissionId: { roleId: user.roleId, permissionId: permission.id } },
      data: { deletedAt: new Date() },
    });
    await http().get('/api/v1/admin/users').set(bearer(token)).expect(403);
    await ensureRbac(prisma);
    await http().get('/api/v1/admin/users').set(bearer(token)).expect(200);
  });
});
