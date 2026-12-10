import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { bearer, ensureRbac, createTestUser, signAccessToken } from './fixtures/auth.helper';
import { personnelGraph } from './fixtures/personnel.factory';
import { RuntimeHttp } from './fixtures/runtime-http';
import { verifyPersonnel } from './fixtures/personnel-runtime';
import { PasswordService } from '@modules/auth/password.service';
import { ConfigService } from '@nestjs/config';
import type { ThrottleConfig } from '@config/configuration';

describe('Personnel HTTP CRUD', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  const http = () => request(app.getHttpServer() as Server);
  beforeAll(async () => {
    app = await createTestApp();
    app.get(ConfigService).getOrThrow<ThrottleConfig>('throttle').limit = 10000;
    await app.listen(0, '127.0.0.1');
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);
    token = await signAccessToken(
      app,
      (await createTestUser(prisma, { roleSlug: 'super-admin' })).id,
    );
  });
  afterAll(async () => {
    await app.close();
  });
  it('creates employment for an existing Person with independent review defaults', async () => {
    const graph = await personnelGraph(prisma);
    const result = await http()
      .post('/api/v1/admin/personnel')
      .set(bearer(token))
      .send(graph.input)
      .expect(201);
    expect(result.body).toMatchObject({
      success: true,
      data: {
        ...graph.input,
        status: 'UNDER_REVIEW',
        organizationalStatus: 'UNDER_REVIEW',
        city: null,
        unit: null,
        position: null,
        field: null,
        person: {
          id: graph.person.id,
          nationalCode: graph.person.nationalCode,
          phone: graph.person.phone,
        },
        company: { id: graph.company.id, type: 'TYPE_1' },
      },
    });
    expect(await prisma.base.person.count({ where: { id: graph.person.id } })).toBe(1);
  });
  it.each([
    ['POST', '/api/v1/admin/personnel'],
    ['GET', '/api/v1/admin/personnel'],
    ['GET', '/api/v1/admin/personnel/all'],
    ['GET', '/api/v1/admin/personnel/01900000-0000-4000-8000-000000000001'],
    ['PATCH', '/api/v1/admin/personnel/01900000-0000-4000-8000-000000000001'],
    ['DELETE', '/api/v1/admin/personnel/01900000-0000-4000-8000-000000000001'],
  ])('denies default admin and user without feature grants for %s %s', async (method, path) => {
    const admin = await signAccessToken(
      app,
      (await createTestUser(prisma, { roleSlug: 'admin' })).id,
    );
    const member = await signAccessToken(
      app,
      (await createTestUser(prisma, { roleSlug: 'user' })).id,
    );
    const client = (access: string) =>
      fetch(`${awaitedUrl}${path}`, { method, headers: { authorization: `Bearer ${access}` } });
    const awaitedUrl = await app.getUrl();
    expect((await client(admin)).status).toBe(403);
    expect((await client(member)).status).toBe(403);
  });
  it('verifies the complete CRUD, reference, filtering, concurrency, projection and context contract over TCP', async () => {
    await verifyPersonnel(
      new RuntimeHttp(await app.getUrl()),
      prisma,
      token,
      app.get(PasswordService),
    );
  }, 120000);
});
