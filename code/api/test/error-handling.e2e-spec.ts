import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { createTestApp } from './create-test-app';

interface ErrorEnvelope {
  success: false;
  message: string;
  errors: unknown[];
  code: string;
  timestamp: string;
  path: string;
}

interface SuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
}

describe('Global error handling (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp(true);
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns a 404 with the standard error envelope', async () => {
    const response = await request(app.getHttpServer() as Server)
      .get('/api/v1/does-not-exist')
      .expect(404);
    const body = response.body as ErrorEnvelope;

    expect(body).toMatchObject({
      success: false,
      code: ERROR_CODES.NOT_FOUND,
      message: MESSAGES.NOT_FOUND,
      errors: [],
      path: '/api/v1/does-not-exist',
    });
    expect(typeof body.timestamp).toBe('string');
  });

  it('returns a generic 500 without leaking the internal error', async () => {
    const response = await request(app.getHttpServer() as Server)
      .get('/api/v1/__test__/boom')
      .expect(500);
    const body = response.body as ErrorEnvelope;

    expect(body).toMatchObject({
      success: false,
      code: ERROR_CODES.INTERNAL_SERVER_ERROR,
      message: MESSAGES.INTERNAL_SERVER_ERROR,
      errors: [],
    });
    expect(JSON.stringify(body)).not.toContain('secret database password');
  });

  it('does not double-wrap an already standard payload', async () => {
    const response = await request(app.getHttpServer() as Server)
      .get('/api/v1/__test__/already-wrapped')
      .expect(200);
    const body = response.body as SuccessEnvelope<{ id: number }>;

    expect(body).toEqual({
      success: true,
      message: 'already-wrapped',
      data: { id: 1 },
    });
  });
});
