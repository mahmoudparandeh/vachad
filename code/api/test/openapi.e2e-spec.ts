import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { createSwaggerDocument } from '@/bootstrap';
import { createTestApp } from './create-test-app';

describe('OpenAPI contract (integration)', () => {
  it('documents the protected lookup and strict nested-versus-legacy alternatives without identity reassignment', () => {
    const document = createSwaggerDocument(app);
    expect(document.paths['/api/v1/admin/persons/lookup']?.post).toHaveProperty(
      'x-required-permissions',
      ['persons.read'],
    );
    expect(document.paths['/api/v1/admin/persons/lookup']?.post?.security).toEqual([
      { 'access-token': [] },
    ]);
    expect(document.components?.schemas?.CreateUnifiedUserDto).toMatchObject({
      additionalProperties: false,
      required: ['person', 'user'],
    });
    expect(document.components?.schemas?.UpdateUnifiedCompanionDto).toMatchObject({
      additionalProperties: false,
      anyOf: [{ required: ['person'] }, { required: ['companion'] }],
    });
    expect(document.components?.schemas?.UpdateCompanionDto).not.toHaveProperty(
      'properties.personId',
    );
    expect(document.components?.schemas?.PersonInputDto).toMatchObject({
      additionalProperties: false,
      required: expect.arrayContaining(['firstName', 'lastName', 'nationalCode']) as unknown,
      properties: {
        phone: { type: 'string', nullable: true },
        birthDate: { type: 'string', nullable: true, format: 'date' },
      },
    });
    expect(document.components?.schemas?.PersonLookupResponseDto).toHaveProperty(
      'properties.person.nullable',
      true,
    );
  });
  it('documents companion all with required parent, exact enum and nullable date-only Person fields', () => {
    const document = createSwaggerDocument(app);
    const all = document.paths['/api/v1/admin/personnel-companions/all']?.get;
    const params = all?.parameters as Array<{ name: string; required?: boolean }>;
    expect(params.find((p) => p.name === 'parentId')?.required).toBe(true);
    expect(params.some((p) => ['page', 'limit'].includes(p.name))).toBe(false);
    expect(all).toHaveProperty('x-required-permissions', ['personnel-companions.read']);
    expect(all?.summary).toMatch(/[\u0600-\u06ff]/);
    expect(document.components?.schemas?.CreateCompanionDto).toMatchObject({
      properties: {
        relationship: { enum: ['CHILD', 'FATHER', 'MOTHER', 'SPOUSE'] },
        cityId: { type: 'string', nullable: true, format: 'uuid' },
      },
    });
    expect(document.components?.schemas?.CompanionPersonDto).toMatchObject({
      properties: {
        birthDate: { type: 'string', format: 'date', nullable: true },
        phone: { type: 'string', nullable: true },
      },
    });
  });
  it('documents personnel enums, nullable UUIDs, immutable identity, ADMIN grants and unpaginated all', () => {
    const document = createSwaggerDocument(app);
    const collection = document.paths['/api/v1/admin/personnel'];
    const all = document.paths['/api/v1/admin/personnel/all']?.get;
    const record = document.paths['/api/v1/admin/personnel/{id}'];
    expect(collection?.post).toHaveProperty('x-required-permissions', ['personnel.create']);
    expect(collection?.get).toHaveProperty('x-required-permissions', ['personnel.read']);
    expect(all).toHaveProperty('x-required-permissions', ['personnel.read']);
    expect(record?.patch).toHaveProperty('x-required-permissions', ['personnel.update']);
    expect(record?.delete).toHaveProperty('x-required-permissions', ['personnel.delete']);
    expect(all?.security).toEqual([{ 'access-token': [] }]);
    expect(all?.summary).toMatch(/[\u0600-\u06ff]/);
    expect((all?.parameters as Array<{ name: string }>).map((item) => item.name)).not.toEqual(
      expect.arrayContaining(['page', 'limit']),
    );
    expect(document.components?.schemas?.UpdatePersonnelDto).not.toHaveProperty(
      'properties.personId',
    );
    expect(document.components?.schemas?.CreatePersonnelDto).toMatchObject({
      properties: {
        cityId: { type: 'string', format: 'uuid', nullable: true },
        status: { enum: ['UNDER_REVIEW', 'APPROVED', 'REJECTED'], default: 'UNDER_REVIEW' },
        organizationalStatus: {
          enum: ['UNDER_REVIEW', 'APPROVED', 'REJECTED'],
          default: 'UNDER_REVIEW',
        },
      },
      required: expect.arrayContaining(['personId', 'companyId', 'personnelCode']) as unknown,
    });
    expect(document.components?.schemas?.PersonnelAllEnvelopeDto).toMatchObject({
      properties: {
        data: { type: 'array', items: { $ref: '#/components/schemas/PersonnelResponseDto' } },
      },
    });
  });
  it('advertises 98 operations with unique IDs, separate website DTO and nullable string phone', () => {
    const document = createSwaggerDocument(app);
    const operations = Object.values(document.paths).flatMap((item) =>
      ['get', 'post', 'patch', 'delete', 'put'].flatMap((method) => {
        const operation = item?.[method as 'get'];
        return operation ? [operation] : [];
      }),
    );
    expect(operations).toHaveLength(98);
    expect(new Set(operations.map((operation) => operation.operationId)).size).toBe(98);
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

  it.each(['/api/v1/files/public/{filename}', '/api/v1/admin/files/private/{id}'])(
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
    const identify = document.paths['/api/v1/admin/auth/identify']?.post;
    const refresh = document.paths['/api/v1/admin/auth/refresh']?.post;
    const users = document.paths['/api/v1/admin/users']?.get;
    expect(identify?.responses['200']).toHaveProperty('content');
    expect(refresh?.responses['401']).toHaveProperty('content');
    expect(users).toHaveProperty('x-required-permissions', ['users.read']);
    expect(document.paths['/api/v1/admin/auth/me']?.get?.security).toEqual([
      { 'access-token': [] },
    ]);
    expect(document.paths).toHaveProperty('/api/v1/files/public/{filename}');
    expect(document.paths).toHaveProperty('/api/v1/admin/files/private/{id}');
    expect(document.paths).not.toHaveProperty('/api/v1/admin/files/{id}/purge');
  });

  it('keeps every admin operation under the admin prefix without moving website or public routes', () => {
    const paths = Object.keys(createSwaggerDocument(app).paths);
    const adminResourcePrefixes = [
      'users',
      'persons',
      'roles',
      'permissions',
      'companies',
      'cities',
      'units',
      'positions',
      'fields',
      'personnel',
      'personnel-companions',
      'sms',
    ];

    for (const prefix of adminResourcePrefixes) {
      const flatPaths = paths.filter(
        (path) => path === `/api/v1/${prefix}` || path.startsWith(`/api/v1/${prefix}/`),
      );
      const adminPaths = paths.filter(
        (path) =>
          path === `/api/v1/admin/${prefix}` || path.startsWith(`/api/v1/admin/${prefix}/`),
      );
      expect(flatPaths).toEqual([]);
      expect(adminPaths.length).toBeGreaterThan(0);
    }

    expect(paths).toContain('/api/v1/admin/auth/identify');
    expect(paths).not.toContain('/api/v1/auth/identify');
    expect(paths).toContain('/api/v1/website/auth/me');
    expect(paths).toContain('/api/v1/health');
    expect(paths).toContain('/api/v1/files/public/{filename}');
    expect(paths).toContain('/api/v1/admin/files');
    expect(paths).toContain('/api/v1/admin/files/private/{id}');
    expect(paths).not.toContain('/api/v1/files/private/{id}');
    expect(
      paths.filter(
        (path) =>
          !path.startsWith('/api/v1/admin/') &&
          !path.startsWith('/api/v1/website/') &&
          path !== '/api/v1/health' &&
          path !== '/api/v1/files/public/{filename}',
      ),
    ).toEqual([]);
  });

  it('documents the existing permissions collection as an array with search and no pagination', () => {
    const document = createSwaggerDocument(app);
    const operation = document.paths['/api/v1/admin/permissions']?.get;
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
      const collection = paths[`/api/v1/admin/${resource}`];
      const all = paths[`/api/v1/admin/${resource}/all`]?.get;
      const record = paths[`/api/v1/admin/${resource}/{id}`];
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
      expect(paths).not.toHaveProperty('/api/v1/admin/fields-of-study');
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
      expect(response.body as unknown).toHaveProperty('paths./api/v1/admin/fields/all');
    } finally {
      await swaggerApp.close();
    }
  });
});
