import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

import { AppModule } from '@/app.module';
import { configureApp } from '@/bootstrap';
import { ERROR_CODES } from '@common/constants/error-codes';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';

interface HealthData {
  status: string;
  uptime: number;
  timestamp: string;
  version: string;
  database: { status: string; latencyMs: number };
}

interface SuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
}

interface ErrorEnvelope {
  success: false;
  message: string;
  errors: unknown[];
  code: string;
  timestamp: string;
  path: string;
}

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDatabase('GET /api/v1/health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 200 and the standard success envelope with a real database check', async () => {
    const response = await request(app.getHttpServer() as Server)
      .get('/api/v1/health')
      .expect(200);
    const body = response.body as SuccessEnvelope<HealthData>;

    expect(body.success).toBe(true);
    expect(typeof body.message).toBe('string');
    expect(body.data.status).toBe('ok');
    expect(typeof body.data.uptime).toBe('number');
    expect(typeof body.data.timestamp).toBe('string');
    expect(body.data.version).toBe('1.0.0');
    expect(body.data.database.status).toBe('up');
    expect(typeof body.data.database.latencyMs).toBe('number');
    expect(body.data.database.latencyMs).toBeGreaterThanOrEqual(0);
  });
});

describe('GET /api/v1/health when the database is down (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const prismaMock = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('connection refused')),
    };

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 503 with the standard error envelope', async () => {
    const response = await request(app.getHttpServer() as Server)
      .get('/api/v1/health')
      .expect(503);
    const body = response.body as ErrorEnvelope;

    expect(body).toMatchObject({
      success: false,
      code: ERROR_CODES.DATABASE_UNAVAILABLE,
      errors: [],
      path: '/api/v1/health',
    });
    expect(typeof body.message).toBe('string');
    expect(body.message.length).toBeGreaterThan(0);
    expect(JSON.stringify(body)).not.toContain('connection refused');
  });
});
