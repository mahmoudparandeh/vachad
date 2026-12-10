import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { USER_ROLE_SLUG } from '@common/constants/rbac.constants';
import { UserStatus } from '@/generated/prisma/enums';
import { PrismaService } from '@/prisma/prisma.service';
import { PasswordService } from '@modules/auth/password.service';
import { createTestApp } from './create-test-app';
import { createTestUser, ensureRbac } from './fixtures/auth.helper';
import { testOtp } from './fixtures/otp.helper';

describe('OTP and challenge security (integration/e2e)', () => {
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
  const password = 'Strong-test-password-42';
  function http() {
    return request(app.getHttpServer() as Server);
  }
  async function firstAccount() {
    const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    await http()
      .post('/api/v1/admin/auth/first-login/request-otp')
      .send({ nationalCode: user.nationalCode })
      .expect(200);
    return { ...user, code: testOtp.codeFor(user.phone) };
  }
  async function challengeAccount() {
    const user = await firstAccount();
    const response = await http()
      .post('/api/v1/admin/auth/first-login/verify-otp')
      .send({ nationalCode: user.nationalCode, code: user.code })
      .expect(200);
    return {
      ...user,
      challenge: (response.body as { data: { challenge: string } }).data.challenge,
    };
  }

  it('enforces resend cooldown', async () => {
    const user = await firstAccount();
    await http()
      .post('/api/v1/admin/auth/first-login/request-otp')
      .send({ nationalCode: user.nationalCode })
      .expect(200);
    expect(await prisma.base.otpVerification.count({ where: { userId: user.id } })).toBe(1);
  });

  it('commits wrong-attempt counters and rejects an exhausted OTP', async () => {
    const user = await firstAccount();
    const wrong = user.code === '000000' ? '111111' : '000000';
    await http()
      .post('/api/v1/admin/auth/first-login/verify-otp')
      .send({ nationalCode: user.nationalCode, code: wrong })
      .expect(401);
    const otp = await prisma.base.otpVerification.findFirstOrThrow({ where: { userId: user.id } });
    expect(otp.attempts).toBe(1);
    await prisma.base.otpVerification.update({ where: { id: otp.id }, data: { attempts: 5 } });
    await http()
      .post('/api/v1/admin/auth/first-login/verify-otp')
      .send({ nationalCode: user.nationalCode, code: user.code })
      .expect(401);
  });

  it('rejects expired OTPs', async () => {
    const user = await firstAccount();
    await prisma.base.otpVerification.updateMany({
      where: { userId: user.id },
      data: { expiresAt: new Date(0) },
    });
    await http()
      .post('/api/v1/admin/auth/first-login/verify-otp')
      .send({ nationalCode: user.nationalCode, code: user.code })
      .expect(401);
  });

  it('does not authorize password changes with OTP text alone', async () => {
    const user = await firstAccount();
    await http()
      .post('/api/v1/admin/auth/first-login/set-password')
      .send({ nationalCode: user.nationalCode, challenge: user.code, password })
      .expect(400);
    expect(
      (await prisma.base.user.findUniqueOrThrow({ where: { id: user.id } })).password,
    ).toBeNull();
  });

  it('binds OTP verification to its user', async () => {
    const first = await firstAccount();
    const second = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    await http()
      .post('/api/v1/admin/auth/first-login/verify-otp')
      .send({ nationalCode: second.nationalCode, code: first.code })
      .expect(401);
  });

  it('rejects reused OTP verification', async () => {
    const user = await challengeAccount();
    await http()
      .post('/api/v1/admin/auth/first-login/verify-otp')
      .send({ nationalCode: user.nationalCode, code: user.code })
      .expect(401);
  });

  it('allows only one concurrent OTP verification and issues one challenge', async () => {
    const user = await firstAccount();
    const payload = { nationalCode: user.nationalCode, code: user.code };
    const responses = await Promise.all([
      http().post('/api/v1/admin/auth/first-login/verify-otp').send(payload),
      http().post('/api/v1/admin/auth/first-login/verify-otp').send(payload),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 401]);
    expect(await prisma.base.authChallenge.count({ where: { userId: user.id } })).toBe(1);
  });

  it('does not accept a first-password OTP as a login OTP after the password state changes', async () => {
    const user = await firstAccount();
    await prisma.base.user.update({
      where: { id: user.id },
      data: { password: await app.get(PasswordService).hash(password) },
    });
    await http()
      .post('/api/v1/admin/auth/login/otp/verify')
      .send({ nationalCode: user.nationalCode, code: user.code })
      .expect(401);
    expect(await prisma.base.session.count({ where: { userId: user.id } })).toBe(0);
  });

  it('rejects a challenge belonging to another user', async () => {
    const first = await challengeAccount();
    const second = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    await http()
      .post('/api/v1/admin/auth/first-login/set-password')
      .send({ nationalCode: second.nationalCode, challenge: first.challenge, password })
      .expect(401);
  });

  it('rejects expired challenges', async () => {
    const user = await challengeAccount();
    await prisma.base.authChallenge.updateMany({
      where: { userId: user.id },
      data: { expiresAt: new Date(0) },
    });
    await http()
      .post('/api/v1/admin/auth/first-login/set-password')
      .send({ nationalCode: user.nationalCode, challenge: user.challenge, password })
      .expect(401);
  });

  it('binds challenges to the password operation', async () => {
    const user = await challengeAccount();
    await prisma.base.user.update({
      where: { id: user.id },
      data: { password: await app.get(PasswordService).hash(password) },
    });
    await http()
      .post('/api/v1/admin/auth/forgot-password/reset')
      .send({ nationalCode: user.nationalCode, challenge: user.challenge, password })
      .expect(401);
  });

  it.each(['inactive', 'deleted'] as const)(
    'rejects an %s user during challenge consumption',
    async (state) => {
      const user = await challengeAccount();
      await prisma.base.user.update({
        where: { id: user.id },
        data: state === 'inactive' ? { status: UserStatus.INACTIVE } : { deletedAt: new Date() },
      });
      await http()
        .post('/api/v1/admin/auth/first-login/set-password')
        .send({ nationalCode: user.nationalCode, challenge: user.challenge, password })
        .expect(401);
    },
  );

  it('allows only one concurrent challenge consumption', async () => {
    const user = await challengeAccount();
    const payload = { nationalCode: user.nationalCode, challenge: user.challenge, password };
    const responses = await Promise.all([
      http().post('/api/v1/admin/auth/first-login/set-password').send(payload),
      http().post('/api/v1/admin/auth/first-login/set-password').send(payload),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 401]);
    expect(await prisma.base.session.count({ where: { userId: user.id } })).toBe(0);
  });

  it('invalidates older OTPs and challenges when a new OTP is requested', async () => {
    const user = await challengeAccount();
    await prisma.base.otpVerification.updateMany({
      where: { userId: user.id },
      data: { createdAt: new Date(0) },
    });
    await http()
      .post('/api/v1/admin/auth/first-login/request-otp')
      .send({ nationalCode: user.nationalCode })
      .expect(200);
    await http()
      .post('/api/v1/admin/auth/first-login/set-password')
      .send({ nationalCode: user.nationalCode, challenge: user.challenge, password })
      .expect(401);
    expect(
      await prisma.base.otpVerification.count({ where: { userId: user.id, consumedAt: null } }),
    ).toBe(1);
  });

  it.each(['login/otp/request', 'forgot-password/request-otp'])(
    'returns the same generic request outcome for a passwordless user at %s',
    async (path) => {
      const user = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
      await http()
        .post(`/api/v1/admin/auth/${path}`)
        .send({ nationalCode: user.nationalCode })
        .expect(200);
    },
  );
});
