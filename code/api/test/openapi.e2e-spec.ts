import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { createSwaggerDocument } from '@/bootstrap';
import { createTestApp } from './create-test-app';

describe('OpenAPI contract (integration)', () => {
  it('advertises 94 operations with unique IDs, separate website DTO and nullable string phone', () => {
    const document = createSwaggerDocument(app);
    const operations = Object.values(document.paths).flatMap((item) =>
      ['get', 'post', 'patch', 'delete', 'put'].flatMap((method) => {
        const operation = item?.[method as 'get'];
        return operation ? [operation] : [];
      }),
    );
    expect(operations).toHaveLength(94);
    expect(new Set(operations.map((operation) => operation.operationId)).size).toBe(94);
    expect(document.paths['/api/v1/website/auth/me']?.get?.responses['200']).toMatchObject({
      content: {
        'application/json': { schema: { $ref: '#/components/schemas/WebsiteMeEnvelopeDto' } },
      },
    });
    expect(document.components?.schemas?.WebsiteMeResponseDto).toMatchObject({
      properties: { phone: { type: 'string', nullable: true }, accountType: { enum: ['WEBSITE'] } },
    });
    expect(document.components?.schemas?.UserResponseDto).toMatchObject({
      properties: { phone: { type: 'string', nullable: true } },
    });
    expect(document.components?.schemas?.WebsiteMeResponseDto).not.toHaveProperty(
      'properties.role',
    );
  });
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

  it('documents the existing permissions collection as an array with search and no pagination', () => {
    const document = createSwaggerDocument(app);
    const operation = document.paths['/api/v1/permissions']?.get;
    const parameters = operation?.parameters as Array<{ name: string }>;

    expect(parameters.map((parameter) => parameter.name)).toEqual(['search']);
    expect(operation).toHaveProperty('x-required-permissions', ['permissions.read']);
    expect(operation?.security).toEqual([{ 'access-token': [] }]);
    expect(document.components?.schemas?.['PermissionListResponseEnvelopeDto']).toMatchObject({
      properties: {
        data: { type: 'array', items: { $ref: '#/components/schemas/PermissionResponseDto' } },
      },
    });
    expect(document.components?.schemas).not.toHaveProperty('PermissionListResponseDto');
  });

  it.each(['cities', 'units', 'positions', 'fields'])(
    'documents all six %s operations with Persian descriptions, grants and safe error contracts',
    (resource) => {
      const paths = createSwaggerDocument(app).paths;
      const collection = paths[`/api/v1/${resource}`];
      const all = paths[`/api/v1/${resource}/all`]?.get;
      const record = paths[`/api/v1/${resource}/{id}`];
      expect(collection?.post).toHaveProperty('x-required-permissions', [`${resource}.create`]);
      expect(collection?.get).toHaveProperty('x-required-permissions', [`${resource}.read`]);
      expect(all).toHaveProperty('x-required-permissions', [`${resource}.read`]);
      expect(record?.get).toHaveProperty('x-required-permissions', [`${resource}.read`]);
      expect(record?.patch).toHaveProperty('x-required-permissions', [`${resource}.update`]);
      expect(record?.delete).toHaveProperty('x-required-permissions', [`${resource}.delete`]);
      expect(all?.summary).toMatch(/[\u0600-\u06ff]/);
      expect(record?.patch?.description).toMatch(/چرخه/);
      expect(record?.delete?.responses).toHaveProperty('409');
      expect(collection?.post?.responses).toHaveProperty('400');
      expect(all?.responses).toHaveProperty('401');
      expect(all?.responses).toHaveProperty('403');
      expect(all?.security).toEqual([{ 'access-token': [] }]);
      const parameters = all?.parameters as Array<{ name: string; description: string }>;
      expect(parameters.map((parameter) => parameter.name)).toEqual(
        expect.arrayContaining([
          'status',
          'parentId',
          'search',
          'hierarchical',
          'sortBy',
          'sortOrder',
        ]),
      );
      expect(parameters.map((parameter) => parameter.name)).not.toEqual(
        expect.arrayContaining(['page', 'limit']),
      );
      expect(parameters.find((parameter) => parameter.name === 'parentId')?.description).toContain(
        'null',
      );
      expect(paths).not.toHaveProperty('/api/v1/fields-of-study');
    },
  );

  it('serves Swagger HTML at /swagger and the live raw spec at /swagger-json when enabled', async () => {
    // Enable docs before configureApp for a separate, otherwise real application.
    const swaggerApp = await createTestApp(false, { swagger: true });
    try {
      await request(swaggerApp.getHttpServer() as Server)
        .get('/swagger/')
        .expect(200)
        .expect('Content-Type', /html/);
      const response = await request(swaggerApp.getHttpServer() as Server)
        .get('/swagger-json')
        .expect(200);
      expect(response.body as unknown).toHaveProperty('paths./api/v1/fields/all');
    } finally {
      await swaggerApp.close();
    }
  });
});
