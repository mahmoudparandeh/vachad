import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { bearer, createTestUser, ensureRbac, signAccessToken } from './fixtures/auth.helper';
import { personInput } from './fixtures/identity.factory';
import { personnelGraph } from './fixtures/personnel.factory';

describe('Unified Person contracts', () => {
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
  it('looks up only the safe identity without changing the Person row', async () => {
    const input = personInput({ fatherName: 'Father', gender: 'OTHER', birthDate: '2000-02-29' });
    const person = await prisma.base.person.create({
      data: { ...input, birthDate: new Date('2000-02-29') },
    });
    const result = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/persons/lookup')
      .set(bearer(token))
      .send({ nationalCode: person.nationalCode })
      .expect(200);
    expect((result.body as { data: unknown }).data).toEqual({
      exists: true,
      person: { id: person.id, ...input },
    });
    expect(await prisma.base.person.findUnique({ where: { id: person.id } })).toEqual(person);
  });
  it('creates personnel with a new Person atomically then authoritatively reuses it', async () => {
    const graph = await personnelGraph(prisma);
    const person = personInput({ phone: null });
    const personnel = { companyId: graph.company.id, personnelCode: person.nationalCode };
    const http = request(app.getHttpServer() as Server);
    const created = await http
      .post('/api/v1/admin/personnel')
      .set(bearer(token))
      .send({ person, personnel })
      .expect(201);
    const before = await prisma.base.person.findUniqueOrThrow({
      where: { id: (created.body as { data: { personId: string } }).data.personId },
    });
    const reused = await http
      .post('/api/v1/admin/personnel')
      .set(bearer(token))
      .send({
        person: { ...personInput(), nationalCode: person.nationalCode },
        personnel: { ...personnel, personnelCode: `second-${person.nationalCode}` },
      })
      .expect(201);
    expect((reused.body as { data: { personId: string } }).data.personId).toBe(before.id);
    expect(await prisma.base.person.findUnique({ where: { id: before.id } })).toEqual(before);
  });
});
