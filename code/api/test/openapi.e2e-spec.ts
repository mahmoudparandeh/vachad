import type { INestApplication } from '@nestjs/common';
import { createSwaggerDocument } from '@/bootstrap';
import { createTestApp } from './create-test-app';

describe('OpenAPI contract (integration)', () => {
  let app: INestApplication;
  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app.close();
  });

  it.each(['/api/v1/files/public/{filename}', '/api/v1/files/private/{id}'])(
    'documents the binary success response for %s',
    (path) => {
      const response = createSwaggerDocument(app).paths[path]?.get?.responses['200'];
      expect(response).toMatchObject({
        content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } },
      });
    },
  );

  it('documents authentication, permission metadata and all request/response envelopes', () => {
    const document = createSwaggerDocument(app);
    const identify = document.paths['/api/v1/auth/identify']?.post;
    const refresh = document.paths['/api/v1/auth/refresh']?.post;
    const users = document.paths['/api/v1/users']?.get;
    expect(identify?.responses['200']).toHaveProperty('content');
    expect(refresh?.responses['401']).toHaveProperty('content');
    expect(users).toHaveProperty('x-required-permissions', ['users.read']);
    expect(document.paths['/api/v1/auth/me']?.get?.security).toEqual([{ 'access-token': [] }]);
    expect(document.paths).toHaveProperty('/api/v1/files/public/{filename}');
    expect(document.paths).not.toHaveProperty('/api/v1/files/{id}/purge');
  });
});
