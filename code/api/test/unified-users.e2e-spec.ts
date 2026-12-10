import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { bearer, createTestUser, ensureRbac, signAccessToken } from './fixtures/auth.helper';
import { personInput } from './fixtures/identity.factory';

describe('Unified user writes', () => {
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
  it('creates an account with full nested identity and preserves account timestamps on identity-only PATCH', async () => {
    const person = personInput({ phone: null, fatherName: 'Father' });
    const role = await prisma.base.role.findUniqueOrThrow({ where: { slug: 'user' } });
    const http = request(app.getHttpServer() as Server);
    const created = await http
      .post('/api/v1/admin/users')
      .set(bearer(token))
      .send({ person, user: { roleId: role.id } })
      .expect(201);
    const id = (created.body as { data: { id: string } }).data.id;
    const before = await prisma.base.user.findUniqueOrThrow({ where: { id } });
    expect(before.password).toBeNull();
    expect((created.body as { data: { person: unknown } }).data.person).toMatchObject(person);
    await http
      .patch(`/api/v1/admin/users/${id}`)
      .set(bearer(token))
      .send({ person: { firstName: 'Updated' } })
      .expect(200);
    expect(await prisma.base.user.findUnique({ where: { id } })).toEqual(before);
  });
});
