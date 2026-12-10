import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { bearer, createTestUser, ensureRbac, signAccessToken } from './fixtures/auth.helper';
import { personInput } from './fixtures/identity.factory';
import { companionGraph } from './fixtures/companion.factory';

describe('Unified companion writes', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  beforeAll(async () => {
    app = await createTestApp();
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
  it('creates identity and companion together and patches only the associated identity', async () => {
    const graph = await companionGraph(prisma);
    const person = personInput({ phone: null });
    const http = request(app.getHttpServer() as Server);
    const created = await http
      .post('/api/v1/admin/personnel-companions')
      .set(bearer(token))
      .send({
        person,
        companion: { parentId: graph.parent.id, relationship: 'CHILD' },
      })
      .expect(201);
    const id = (created.body as { data: { id: string } }).data.id;
    const before = await prisma.base.personnelCompanion.findUniqueOrThrow({ where: { id } });
    await http
      .patch(`/api/v1/admin/personnel-companions/${id}`)
      .set(bearer(token))
      .send({ person: { firstName: 'Updated' } })
      .expect(200);
    expect(await prisma.base.personnelCompanion.findUnique({ where: { id } })).toEqual(before);
    await http
      .patch(`/api/v1/admin/personnel-companions/${id}`)
      .set(bearer(token))
      .send({ personId: graph.person.id })
      .expect(400);
  });
});
