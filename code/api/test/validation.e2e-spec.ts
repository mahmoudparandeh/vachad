import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { ERROR_CODES } from '@common/constants/error-codes';
import { MESSAGES } from '@common/constants/messages.fa';
import { createTestApp } from './create-test-app';

interface ValidationErrorBody {
  success: false;
  message: string;
  errors: Array<{ field: string; message: string }>;
  code: string;
  timestamp: string;
  path: string;
}

interface SuccessEnvelope<T> {
  success: true;
  message: string;
  data: T;
}

describe('Global validation (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp(true);
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects an unknown property with the standard error envelope', async () => {
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/__test__/validation')
      .send({ name: 'Ali', age: 30, extra: 'nope' })
      .expect(400);

    const body = response.body as ValidationErrorBody;

    expect(body.success).toBe(false);
    expect(body.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(body.message).toBe(MESSAGES.VALIDATION_FAILED);
    expect(Array.isArray(body.errors)).toBe(true);
    expect(body.errors.length).toBeGreaterThan(0);
    expect(body.errors[0]).toMatchObject({
      field: 'extra',
      message: MESSAGES.UNKNOWN_PROPERTY,
    });
    expect(typeof body.timestamp).toBe('string');
    expect(body.path).toBe('/api/v1/__test__/validation');
  });

  it('rejects a missing required field with a Persian message', async () => {
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/__test__/validation')
      .send({ age: 30 })
      .expect(400);

    const body = response.body as ValidationErrorBody;

    expect(body.code).toBe(ERROR_CODES.VALIDATION_ERROR);
    expect(body.errors.some((error) => error.field === 'name')).toBe(true);
  });

  it('accepts a valid DTO and wraps the result', async () => {
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/__test__/validation')
      .send({ name: 'Ali', age: 30 })
      .expect(201);

    const body = response.body as SuccessEnvelope<{ name: string; age: number }>;

    expect(body).toMatchObject({
      success: true,
      data: { name: 'Ali', age: 30 },
    });
    expect(typeof body.message).toBe('string');
  });
});
