import { readFileSync } from 'node:fs';
import type { Server } from 'node:http';
import { resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import type { ThrottleConfig } from '@config/configuration';

import { createTestApp } from './create-test-app';
import { personInput } from './fixtures/identity.factory';

const document = JSON.parse(readFileSync(resolve('openapi.json'), 'utf8')) as OpenAPIObject;
const methods = ['get', 'post', 'patch', 'put', 'delete'] as const;
const adminOperations = Object.entries(document.paths)
  .filter(([path]) => path.startsWith('/api/v1/admin/'))
  .flatMap(([path, item]) =>
    methods.flatMap((method) => (item?.[method] ? [{ method, path }] : [])),
  );

describe('Admin route cutover (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
    app.get(ConfigService).getOrThrow<ThrottleConfig>('throttle').limit = 10000;
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(adminOperations)('removes the flat alias for $method $path', async ({ method, path }) => {
    const flatPath = path.replace('/admin/', '/').replace(/\{[^}]+\}/g, 'not-a-resource');
    const response = await request(app.getHttpServer() as Server)
      [method](flatPath)
      .expect(404);

    expect(response.body as unknown).toMatchObject({ success: false });
  });

  it.each(['/api/v1/admin/auth/identify', '/api/v1/website/auth/identify'])(
    'preserves the identify contract at %s',
    async (path) => {
      const { nationalCode } = personInput();
      const response = await request(app.getHttpServer() as Server)
        .post(path)
        .send({ nationalCode })
        .expect(200);

      expect(response.body as unknown).toMatchObject({
        success: true,
        data: { flow: 'CONTINUE', methods: ['PASSWORD', 'OTP'] },
      });
    },
  );

  it('keeps strict identify validation after the admin route move', async () => {
    const { nationalCode } = personInput();
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/auth/identify')
      .send({ nationalId: nationalCode })
      .expect(400);

    expect(response.body as unknown).toMatchObject({
      success: false,
      code: 'VALIDATION_ERROR',
    });
  });
});
