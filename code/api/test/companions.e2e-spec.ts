import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { bearer, ensureRbac, createTestUser, signAccessToken } from './fixtures/auth.helper';
import { companionGraph } from './fixtures/companion.factory';
import { RuntimeHttp } from './fixtures/runtime-http';
import { verifyCompanions } from './fixtures/companion-runtime';
import { PasswordService } from '@modules/auth/password.service';
import { ConfigService } from '@nestjs/config';
import type { ThrottleConfig } from '@config/configuration';

describe('Personnel companions HTTP CRUD', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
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
  it('creates a companion for an under-review employment using only an existing Person', async () => {
    const graph = await companionGraph(prisma);
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/personnel-companions')
      .set(bearer(token))
      .send(graph.input)
      .expect(201);
    expect(response.body).toMatchObject({
      success: true,
      data: {
        ...graph.input,
        city: null,
        cityId: null,
        person: {
          id: graph.person.id,
          nationalCode: graph.person.nationalCode,
          birthDate: '2000-02-29',
        },
        parent: { id: graph.parent.id, personnelCode: graph.parent.personnelCode },
      },
    });
  });
  it('verifies all companion HTTP contracts, projections, identity isolation and lock compatibility', async () => {
    await verifyCompanions(
      new RuntimeHttp(await app.getUrl()),
      prisma,
      token,
      app.get(PasswordService),
    );
  }, 120000);
});
