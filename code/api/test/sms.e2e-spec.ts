import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '@/app.module';
import { configureApp } from '@/bootstrap';
import { PrismaService } from '@/prisma/prisma.service';
import { SMS_HTTP } from '@modules/sms/sms-provider';
import { SmsCategory } from '@/generated/prisma/enums';
import { loadTestEnvironment, verifyTestDatabaseIdentity } from './test-environment';
import { bearer, createCustomRole, createTestUser, ensureRbac, signAccessToken } from './fixtures/auth.helper';

describe('POST /api/v1/admin/sms/send', () => {
  interface SmsResponseBody {
    data: { batchId: string; total: number; accepted: number; failed: number; partialSuccess: boolean; results: Array<{ userId: string; status: string; errorCode: string | null }>; replayed: boolean };
  }
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let validUserId: string;
  let invalidPhoneUserId: string;
  const postForm = jest.fn();

  beforeAll(async () => {
    await verifyTestDatabaseIdentity(loadTestEnvironment());
    process.env.SMS_ENABLED = 'true';
    process.env.SMS_PRIMARY_PROVIDER = 'kavenegar';
    process.env.SMS_PROVIDER_ORDER = 'kavenegar,melipayamak';
    process.env.SMS_FAILOVER_ENABLED = 'false';
    process.env.SMS_MAX_RETRIES_PER_PROVIDER = '0';
    process.env.SMS_REQUEST_TIMEOUT = '1000';
    process.env.SMS_TOTAL_TIMEOUT = '5000';
    process.env.SMS_CONCURRENCY = '2';
    process.env.SMS_CONTENT_HASH_KEY = 'sms-e2e-independent-hmac-key-20261208';
    process.env.SMS_KAVENEGAR_ENABLED = 'true';
    process.env.SMS_KAVENEGAR_API_KEY = '1234567890abcdef';
    process.env.SMS_KAVENEGAR_SENDER = '10004346';
    process.env.SMS_MELIPAYAMAK_ENABLED = 'false';
    postForm.mockResolvedValue({ status: 200, body: { return: { status: 200 }, entries: [{ messageid: 8792343, status: 1 }] } });

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(SMS_HTTP)
      .useValue({ postForm })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);
    const role = await createCustomRole(prisma, ['sms.send']);
    const valid = await createTestUser(prisma, { roleSlug: role.slug });
    const invalid = await createTestUser(prisma, { roleSlug: role.slug });
    validUserId = valid.id;
    invalidPhoneUserId = invalid.id;
    const invalidUser = await prisma.base.user.findUniqueOrThrow({ where: { id: invalid.id }, select: { personId: true } });
    await prisma.base.person.update({ where: { id: invalidUser.personId! }, data: { phone: null } });
    token = await signAccessToken(app, valid.id);
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns independent results for valid and invalid phone recipients and persists safe audit history', async () => {
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/sms/send')
      .set(bearer(token))
      .set('Idempotency-Key', 'sms-e2e-partial-20261208')
      .send({ userIds: [validUserId, invalidPhoneUserId], message: 'متن حساس آزمایش', category: SmsCategory.SYSTEM_NOTIFICATION })
      .expect(200);

    const body = response.body as SmsResponseBody;
    expect(body.data.total).toBe(2);
    expect(body.data.accepted).toBe(1);
    expect(body.data.failed).toBe(1);
    expect(body.data.partialSuccess).toBe(true);
    expect(body.data.results[0]).toMatchObject({ userId: validUserId, status: 'SENT' });
    expect(body.data.results[1]).toMatchObject({ userId: invalidPhoneUserId, status: 'FAILED', errorCode: 'INVALID_PHONE' });
    expect(postForm).toHaveBeenCalledTimes(1);

    const batch = await prisma.base.smsBatch.findUniqueOrThrow({ where: { id: body.data.batchId }, include: { logs: { include: { attempts: true } } } });
    expect(batch).not.toHaveProperty('message');
    expect(batch.logs).toHaveLength(2);
    expect(batch.logs.find((log) => log.status === 'SENT')?.attempts[0]?.provider).toBe('kavenegar');
    expect(batch.logs.find((log) => log.status === 'FAILED')?.errorCode).toBe('INVALID_PHONE');
  });

  it('replays an idempotent request without calling the provider again', async () => {
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/sms/send')
      .set(bearer(token))
      .set('Idempotency-Key', 'sms-e2e-partial-20261208')
      .send({ userIds: [validUserId, invalidPhoneUserId], message: 'متن حساس آزمایش', category: SmsCategory.SYSTEM_NOTIFICATION })
      .expect(200);

    expect((response.body as SmsResponseBody).data.replayed).toBe(true);
    expect(postForm).toHaveBeenCalledTimes(1);
  });

  it('rejects unauthenticated callers before provider access', async () => {
    await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/sms/send')
      .send({ userIds: [validUserId], message: 'تست', category: SmsCategory.LOGIN })
      .expect(401);
    expect(postForm).toHaveBeenCalledTimes(1);
  });
});
