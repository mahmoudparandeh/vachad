import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { USER_ROLE_SLUG } from '@common/constants/rbac.constants';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { createTestUser, ensureRbac } from './fixtures/auth.helper';
import { testOtp } from './fixtures/otp.helper';
import { PasswordService } from '@modules/auth/password.service';
import { bearer, completeAdminRole } from './fixtures/auth.helper';

describe('Authentication flows (e2e)', () => {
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

  async function passwordAccount() {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    await prisma.base.user.update({
      where: { id: user.id },
      data: { password: await app.get(PasswordService).hash('Old-test-password-42') },
    });
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/auth/login/password')
      .send({ nationalCode: user.nationalCode, password: 'Old-test-password-42' })
      .expect(200);
    return {
      user,
      tokens: await completeAdminRole(app, (response.body as { data: unknown }).data, user.roleId),
    };
  }

  it('rotates atomically and persists family revocation after a reuse error', async () => {
    const { user, tokens } = await passwordAccount();
    const http = request(app.getHttpServer() as Server);
    const rotated = await http
      .post('/api/v1/admin/auth/refresh')
      .send({ refreshToken: tokens.refreshToken })
      .expect(200);
    const next = (rotated.body as { data: { accessToken: string; refreshToken: string } }).data;
    expect(next.refreshToken).not.toBe(tokens.refreshToken);
    await http.post('/api/v1/admin/auth/refresh').send({ refreshToken: tokens.refreshToken }).expect(401);
    await http.post('/api/v1/admin/auth/refresh').send({ refreshToken: next.refreshToken }).expect(401);
    await http.get('/api/v1/admin/auth/me').set(bearer(next.accessToken)).expect(401);
    expect(
      await prisma.base.refreshToken.count({ where: { userId: user.id, revokedAt: null } }),
    ).toBe(0);
  });

  it('allows at most one concurrent refresh and revokes the winner after reuse', async () => {
    const { user, tokens } = await passwordAccount();
    const http = request(app.getHttpServer() as Server);
    const responses = await Promise.all([
      http.post('/api/v1/admin/auth/refresh').send({ refreshToken: tokens.refreshToken }),
      http.post('/api/v1/admin/auth/refresh').send({ refreshToken: tokens.refreshToken }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 401]);
    expect(
      await prisma.base.refreshToken.count({ where: { userId: user.id, revokedAt: null } }),
    ).toBe(0);
    expect(await prisma.base.session.count({ where: { userId: user.id, revokedAt: null } })).toBe(
      0,
    );
  });

  it('logs out only the current session and logout-all revokes every remaining session', async () => {
    const { user, tokens } = await passwordAccount();
    const http = request(app.getHttpServer() as Server);
    const second = await http
      .post('/api/v1/admin/auth/login/password')
      .send({ nationalCode: user.nationalCode, password: 'Old-test-password-42' })
      .expect(200);
    const other = await completeAdminRole(
      app,
      (second.body as { data: unknown }).data,
      user.roleId,
    );
    await http.post('/api/v1/admin/auth/logout').set(bearer(tokens.accessToken)).expect(200);
    await http.get('/api/v1/admin/auth/me').set(bearer(tokens.accessToken)).expect(401);
    await http.get('/api/v1/admin/auth/me').set(bearer(other.accessToken)).expect(200);
    await http.post('/api/v1/admin/auth/logout-all').set(bearer(other.accessToken)).expect(200);
    await http.get('/api/v1/admin/auth/me').set(bearer(other.accessToken)).expect(401);
  });

  it('logs in with OTP only for password users and consumes the code once', async () => {
    const { user } = await passwordAccount();
    const http = request(app.getHttpServer() as Server);
    await http
      .post('/api/v1/admin/auth/login/otp/request')
      .send({ nationalCode: user.nationalCode })
      .expect(200);
    const body = { nationalCode: user.nationalCode, code: testOtp.codeFor(user.phone) };
    const response = await http.post('/api/v1/admin/auth/login/otp/verify').send(body).expect(200);
    expect((response.body as { data: object }).data).toHaveProperty('requiresRoleSelection', true);
    await completeAdminRole(app, (response.body as { data: unknown }).data, user.roleId);
    await http.post('/api/v1/admin/auth/login/otp/verify').send(body).expect(401);
  });

  it('requests OTP for a passwordless user without persisting the plaintext', async () => {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/auth/first-login/request-otp')
      .send({ nationalCode: user.nationalCode })
      .expect(200);
    expect(response.body as unknown).toMatchObject({
      success: true,
      data: { expiresIn: expect.any(Number) as unknown },
    });
    const otp = await prisma.base.otpVerification.findFirstOrThrow({ where: { userId: user.id } });
    expect(otp.codeHash).toHaveLength(64);
    expect(JSON.stringify(response.body)).not.toContain(user.phone);
  });

  it('requires an OTP challenge before first password setup and issues tokens only after saving', async () => {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    const http = request(app.getHttpServer() as Server);
    await http
      .post('/api/v1/admin/auth/first-login/request-otp')
      .send({ nationalCode: user.nationalCode })
      .expect(200);
    const verified = await http
      .post('/api/v1/admin/auth/first-login/verify-otp')
      .send({ nationalCode: user.nationalCode, code: testOtp.codeFor(user.phone) })
      .expect(200);
    const { data } = verified.body as { data: { challenge: string } };
    expect(data.challenge).toHaveLength(43);
    expect(data).not.toHaveProperty('accessToken');
    const setup = await http
      .post('/api/v1/admin/auth/first-login/set-password')
      .send({
        nationalCode: user.nationalCode,
        challenge: data.challenge,
        password: 'Strong-test-password-42',
      })
      .expect(200);
    expect((setup.body as { data: object }).data).not.toHaveProperty('accessToken');
    const tokens = await completeAdminRole(
      app,
      (setup.body as { data: unknown }).data,
      user.roleId,
    );
    expect(tokens.accessToken).toEqual(expect.any(String));
    expect(tokens.refreshToken).toEqual(expect.any(String));
    const stored = await prisma.base.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.password).toMatch(/^\$2/);
    await http
      .post('/api/v1/admin/auth/first-login/set-password')
      .send({
        nationalCode: user.nationalCode,
        challenge: data.challenge,
        password: 'Other-test-password-42',
      })
      .expect(401);
  });

  it('resets a password with a purpose-bound challenge, revokes old access and issues NO tokens', async () => {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    await prisma.base.user.update({
      where: { id: user.id },
      data: { password: await app.get(PasswordService).hash('Old-test-password-42') },
    });
    const http = request(app.getHttpServer() as Server);
    const login = await http
      .post('/api/v1/admin/auth/login/password')
      .send({ nationalCode: user.nationalCode, password: 'Old-test-password-42' })
      .expect(200);
    const tokens = await completeAdminRole(
      app,
      (login.body as { data: unknown }).data,
      user.roleId,
    );
    await http
      .post('/api/v1/admin/auth/forgot-password/request-otp')
      .send({ nationalCode: user.nationalCode })
      .expect(200);
    const verified = await http
      .post('/api/v1/admin/auth/forgot-password/verify-otp')
      .send({ nationalCode: user.nationalCode, code: testOtp.codeFor(user.phone) })
      .expect(200);
    const challenge = (verified.body as { data: { challenge: string } }).data.challenge;
    const reset = await http
      .post('/api/v1/admin/auth/forgot-password/reset')
      .send({ nationalCode: user.nationalCode, challenge, password: 'New-test-password-42' })
      .expect(200);
    expect(JSON.stringify(reset.body)).not.toMatch(/accessToken|refreshToken/);
    await http.get('/api/v1/admin/auth/me').set(bearer(tokens.accessToken)).expect(401);
    await http.post('/api/v1/admin/auth/refresh').send({ refreshToken: tokens.refreshToken }).expect(401);
    await http
      .post('/api/v1/admin/auth/login/password')
      .send({ nationalCode: user.nationalCode, password: 'New-test-password-42' })
      .expect(200);
  });
});
