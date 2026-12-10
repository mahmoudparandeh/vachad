import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { UserStatus } from '@/generated/prisma/enums';
import { MESSAGES } from '@common/constants/messages.fa';
import { createSwaggerDocument } from '@/bootstrap';
import { UsersService } from '@modules/users/users.service';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import {
  createCustomRole,
  createTestUser,
  ensureRbac,
  signAccessToken,
} from './fixtures/auth.helper';
import {
  CompanyFixture,
  companyInput,
  companyRepresentativeRow,
  companyRow,
  type CompanyRecord,
} from './fixtures/company.factory';
import { ReferenceFixture, type ReferenceEnvelope } from './fixtures/reference.factory';

const responseBody = (response: { body: unknown }) => response.body as ReferenceEnvelope<unknown>;
const data = <T = unknown>(response: { body: unknown }) => responseBody(response).data as T;

describe('Company management HTTP/database contract', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let fixture: CompanyFixture;
  let denied: string;
  let admin: string;

  beforeAll(async () => {
    app = await createTestApp();
    app.get(ConfigService).getOrThrow<{ limit: number }>('throttle').limit = 10000;
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);
    const actor = await createTestUser(prisma, { roleSlug: 'super-admin' });
    fixture = new CompanyFixture(app, 'companies', await signAccessToken(app, actor.id));
    denied = await signAccessToken(app, (await createTestUser(prisma, { roleSlug: 'user' })).id);
    admin = await signAccessToken(app, (await createTestUser(prisma, { roleSlug: 'admin' })).id);
  });
  afterAll(async () => {
    await app.close();
  });

  it('soft deletes companies through the normal Prisma client while preserving their stored rows', async () => {
    const company = await prisma.base.company.create({ data: companyRow() });
    await prisma.client.company.delete({ where: { id: company.id } });
    expect(await prisma.client.company.findUnique({ where: { id: company.id } })).toBeNull();
    expect(await prisma.client.company.count({ where: { id: company.id } })).toBe(0);
    expect(
      await prisma.client.company.updateMany({
        where: { id: company.id },
        data: { status: false },
      }),
    ).toEqual({ count: 0 });
    const stored = await prisma.base.company.findUniqueOrThrow({ where: { id: company.id } });
    expect(stored.deletedAt).toBeInstanceOf(Date);
  });

  it('soft deletes representative links through the normal Prisma client while preserving their stored rows', async () => {
    const company = await prisma.base.company.create({ data: companyRow() });
    const user = await createTestUser(prisma, { roleSlug: 'user' });
    const link = await prisma.base.companyRepresentative.create({
      data: companyRepresentativeRow(company.id, user.id),
    });
    await prisma.client.companyRepresentative.delete({ where: { id: link.id } });
    expect(
      await prisma.client.companyRepresentative.findUnique({ where: { id: link.id } }),
    ).toBeNull();
    expect(await prisma.client.companyRepresentative.count({ where: { id: link.id } })).toBe(0);
    expect(
      await prisma.client.companyRepresentative.updateMany({
        where: { id: link.id },
        data: { deletedAt: null },
      }),
    ).toEqual({ count: 0 });
    const stored = await prisma.base.companyRepresentative.findUniqueOrThrow({
      where: { id: link.id },
    });
    expect(stored.deletedAt).toBeInstanceOf(Date);
  });

  it('creates a root company with all scalar fields and safe empty relations', async () => {
    const created = await fixture.company();
    expect(created).toMatchObject({
      type: 'TYPE_1',
      parentId: null,
      phone: null,
      status: true,
      deletedAt: null,
      parent: null,
      representatives: [],
    });
    expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it.each(['TYPE_2', 'TYPE_3', 'TYPE_4'] as const)(
    'allows %s below any company type without a type ladder',
    async (type) => {
      const root = await fixture.company();
      const parent = await fixture.company({ type: 'TYPE_4', parentId: root.id });
      const child = await fixture.company({ type, parentId: parent.id });
      expect(child.parent).toMatchObject({
        id: parent.id,
        type: 'TYPE_4',
        parentId: root.id,
        deletedAt: null,
      });
      expect(Object.keys(child.parent!).sort()).toEqual(
        [
          'id',
          'name',
          'type',
          'parentId',
          'phone',
          'status',
          'createdAt',
          'updatedAt',
          'deletedAt',
        ].sort(),
      );
      expect(child).not.toHaveProperty('children');
    },
  );

  it.each([
    { type: 'TYPE_2' },
    { type: 'TYPE_3', parentId: null },
    { type: 'TYPE_4', parentId: null },
    { type: 'TYPE_1', parentId: randomUUID() },
    { type: null },
    { type: '1' },
    { name: null },
    { name: '  ' },
    { status: null },
    { status: 'false' },
    { parentId: 'bad' },
    { phone: '021123' },
    { phone: 9121234567 },
    { representatives: null },
    { representatives: 'bad' },
    { representatives: ['bad'] },
    { unexpected: true },
  ])('rejects invalid create input %p', async (values) => {
    const response = await fixture.post({ ...companyInput(), ...values }).expect(400);
    expect(responseBody(response).code).toBe('VALIDATION_ERROR');
  });

  it.each([
    { name: null },
    { name: '  ' },
    { type: null },
    { type: 'TYPE_5' },
    { status: null },
    { parentId: 'bad' },
    { representatives: null },
    { phone: false },
  ])('rejects invalid patch input %p', async (values) => {
    const item = await fixture.company();
    expect(responseBody(await fixture.patch(item.id, values).expect(400)).code).toBe(
      'VALIDATION_ERROR',
    );
  });

  it('supports omitted/null optional create fields, phone normalization and explicit clearing', async () => {
    const item = await fixture.company({ parentId: null, phone: '+989121234567', status: false });
    expect(item).toMatchObject({ parentId: null, phone: '09121234567', status: false });
    expect(data(await fixture.patch(item.id, { phone: null }).expect(200))).toMatchObject({
      phone: null,
    });
    expect(data(await fixture.patch(item.id, {}).expect(200))).toMatchObject({
      status: false,
      phone: null,
    });
  });

  it('validates effective type and parent on every patch and never silently clears the parent', async () => {
    const root = await fixture.company();
    const child = await fixture.company({ type: 'TYPE_2', parentId: root.id });
    await fixture.patch(child.id, { type: 'TYPE_1' }).expect(400);
    await fixture.patch(child.id, { parentId: null }).expect(400);
    await fixture.patch(root.id, { type: 'TYPE_2' }).expect(400);
    await fixture.patch(root.id, { parentId: child.id }).expect(400);
    expect(data(await fixture.patch(child.id, { type: 'TYPE_3' }).expect(200))).toMatchObject({
      parentId: root.id,
    });
    expect(
      data(await fixture.patch(child.id, { type: 'TYPE_1', parentId: null }).expect(200)),
    ).toMatchObject({ type: 'TYPE_1', parentId: null });
    await fixture.patch(child.id, { type: 'TYPE_4', parentId: root.id }).expect(200);
    await prisma.base.company.update({ where: { id: root.id }, data: { deletedAt: new Date() } });
    expect(
      responseBody(await fixture.patch(child.id, { name: companyInput().name }).expect(400))
        .message,
    ).toBe(MESSAGES.COMPANY_PARENT_NOT_FOUND);
    await fixture.patch(child.id, {}).expect(400);
  });

  it('rejects unknown, deleted and other-entity parents atomically', async () => {
    const deleted = await fixture.company();
    await fixture.remove(deleted.id).expect(200);
    const city = await new ReferenceFixture(app, 'cities', fixture.token).create();
    const responses = await Promise.all(
      [randomUUID(), deleted.id, city.id].map((parentId) =>
        fixture.post(companyInput({ type: 'TYPE_2', parentId })),
      ),
    );
    expect(responses.map((response) => response.status)).toEqual([400, 400, 400]);
    expect(responses.map((response) => responseBody(response).message)).toEqual(
      Array(3).fill(MESSAGES.COMPANY_PARENT_NOT_FOUND),
    );
  });

  it('rejects self and descendant cycles and allows a valid subtree move', async () => {
    const root = await fixture.company();
    const child = await fixture.company({ type: 'TYPE_3', parentId: root.id });
    const grandchild = await fixture.company({ type: 'TYPE_2', parentId: child.id });
    expect(
      responseBody(await fixture.patch(child.id, { parentId: child.id }).expect(400)).message,
    ).toBe(MESSAGES.COMPANY_CYCLE);
    expect(
      responseBody(
        await fixture.patch(root.id, { type: 'TYPE_4', parentId: grandchild.id }).expect(400),
      ).message,
    ).toBe(MESSAGES.COMPANY_CYCLE);
    const other = await fixture.company();
    await fixture.patch(child.id, { parentId: other.id }).expect(200);
    expect(data(await fixture.get(grandchild.id).expect(200))).toMatchObject({
      parentId: child.id,
    });
  });

  it('serializes concurrent reparenting and cannot commit a cycle', async () => {
    const a = await fixture.company();
    const b = await fixture.company();
    const results = await Promise.all([
      fixture.patch(a.id, { type: 'TYPE_2', parentId: b.id }),
      fixture.patch(b.id, { type: 'TYPE_4', parentId: a.id }),
    ]);
    expect(results.map((response) => response.status).sort()).toEqual([200, 400]);
    const rows = await prisma.base.company.findMany({ where: { id: { in: [a.id, b.id] } } });
    expect(rows.filter((row) => row.parentId === null)).toHaveLength(1);
  });

  it('serializes parent deletion against child creation', async () => {
    const parent = await fixture.company();
    const results = await Promise.all([
      fixture.remove(parent.id),
      fixture.post(companyInput({ type: 'TYPE_2', parentId: parent.id })),
    ]);
    expect(results.map((response) => response.status)).not.toContain(500);
    const stored = await prisma.base.company.findUniqueOrThrow({ where: { id: parent.id } });
    const children = await prisma.base.company.count({
      where: { parentId: parent.id, deletedAt: null },
    });
    expect(stored.deletedAt === null || children === 0).toBe(true);
    expect(results.filter((response) => response.status >= 400)).toHaveLength(1);
  });

  it('assigns multiple existing users to multiple companies, including inactive users, without PII leakage', async () => {
    const first = await createTestUser(prisma, { roleSlug: 'user' });
    const second = await createTestUser(prisma, { roleSlug: 'user', status: UserStatus.INACTIVE });
    const a = await fixture.company({ representatives: [first.id, second.id] });
    const b = await fixture.company({ representatives: [first.id] });
    expect(a.representatives.map((user) => user.id).sort()).toEqual([first.id, second.id].sort());
    expect(b.representatives[0]?.id).toBe(first.id);
    expect(Object.keys(a.representatives[0]!).sort()).toEqual(['firstName', 'id', 'lastName']);
    expect(JSON.stringify(a)).not.toMatch(/password|nationalCode|roleId|avatar/);
    expect(JSON.stringify(a)).not.toContain(first.phone);
  });

  it('preserves omitted assignments, replaces and clears them, and restores the same pivot UUID', async () => {
    const first = await createTestUser(prisma, { roleSlug: 'user' });
    const second = await createTestUser(prisma, { roleSlug: 'user' });
    const item = await fixture.company({ representatives: [first.id, second.id] });
    const original = await prisma.base.companyRepresentative.findUniqueOrThrow({
      where: { companyId_userId: { companyId: item.id, userId: first.id } },
    });
    expect(
      data<CompanyRecord>(await fixture.patch(item.id, { status: false }).expect(200))
        .representatives,
    ).toHaveLength(2);
    expect(
      data<CompanyRecord>(
        await fixture.patch(item.id, { representatives: [second.id] }).expect(200),
      ).representatives,
    ).toHaveLength(1);
    await fixture.patch(item.id, { representatives: [] }).expect(200);
    expect(data<CompanyRecord>(await fixture.get(item.id).expect(200)).representatives).toEqual([]);
    await fixture.patch(item.id, { representatives: [first.id] }).expect(200);
    const restored = await prisma.base.companyRepresentative.findUniqueOrThrow({
      where: { companyId_userId: { companyId: item.id, userId: first.id } },
    });
    expect(restored.id).toBe(original.id);
    expect(restored.deletedAt).toBeNull();
    expect(await prisma.base.companyRepresentative.count({ where: { companyId: item.id } })).toBe(
      2,
    );
  });

  it('rejects duplicate UUIDs deterministically including mixed case', async () => {
    const user = await createTestUser(prisma, { roleSlug: 'user' });
    await fixture.post(companyInput({ representatives: [user.id, user.id] })).expect(400);
    const item = await fixture.company();
    await fixture.patch(item.id, { representatives: [user.id, user.id.toUpperCase()] }).expect(400);
  });

  it('rolls back company and link changes for a missing or deleted representative', async () => {
    const user = await createTestUser(prisma, { roleSlug: 'user' });
    const deleted = await createTestUser(prisma, { roleSlug: 'user', deletedAt: new Date() });
    const input = companyInput({ representatives: [user.id, deleted.id] });
    expect(responseBody(await fixture.post(input).expect(400)).message).toBe(
      MESSAGES.COMPANY_REPRESENTATIVE_NOT_FOUND,
    );
    expect(await prisma.base.company.count({ where: { name: input.name } })).toBe(0);
    const item = await fixture.company({ representatives: [user.id] });
    const links = await prisma.base.companyRepresentative.findMany({
      where: { companyId: item.id },
    });
    await fixture.patch(item.id, { name: input.name, representatives: [randomUUID()] }).expect(400);
    expect(data(await fixture.get(item.id).expect(200))).toEqual(item);
    expect(
      await prisma.base.companyRepresentative.findMany({ where: { companyId: item.id } }),
    ).toEqual(links);
    const root = await fixture.company();
    await fixture
      .patch(item.id, { type: 'TYPE_3', parentId: randomUUID(), representatives: [] })
      .expect(400);
    expect(data<CompanyRecord>(await fixture.get(item.id).expect(200)).representatives).toEqual(
      item.representatives,
    );
    await fixture
      .patch(item.id, { type: 'TYPE_3', parentId: root.id, representatives: [deleted.id] })
      .expect(400);
  });

  it('explicitly excludes deleted users, links and parents from every nested projection', async () => {
    const first = await createTestUser(prisma, { roleSlug: 'user' });
    const second = await createTestUser(prisma, { roleSlug: 'user' });
    const parent = await fixture.company();
    const child = await fixture.company({
      type: 'TYPE_2',
      parentId: parent.id,
      representatives: [first.id, second.id],
    });
    await app.get(UsersService).remove(first.id);
    await prisma.base.companyRepresentative.updateMany({
      where: { companyId: child.id, userId: second.id },
      data: { deletedAt: new Date() },
    });
    await prisma.base.company.update({ where: { id: parent.id }, data: { deletedAt: new Date() } });
    const detail = data<CompanyRecord>(await fixture.get(child.id).expect(200));
    expect(detail).toMatchObject({ parent: null, representatives: [] });
    const all = data(await fixture.all({ search: child.name }).expect(200));
    const grouped = data(await fixture.grouped({ search: child.name }).expect(200));
    expect(all).toEqual([detail]);
    expect(grouped).toEqual({ '1': [], '2': [detail], '3': [], '4': [] });
    expect(
      data<{ items: CompanyRecord[] }>(await fixture.list({ search: child.name }).expect(200))
        .items,
    ).toEqual([detail]);
  });

  it('returns flat all and four groups with identical scalar, parent and representative projections', async () => {
    const prefix = randomUUID();
    const user = await createTestUser(prisma, { roleSlug: 'user' });
    const root = await fixture.company({ name: `${prefix} A`, representatives: [user.id] });
    const two = await fixture.company({
      name: `${prefix} B`,
      type: 'TYPE_2',
      parentId: root.id,
      representatives: [user.id],
    });
    const three = await fixture.company({ name: `${prefix} C`, type: 'TYPE_3', parentId: two.id });
    const four = await fixture.company({ name: `${prefix} D`, type: 'TYPE_4', parentId: three.id });
    const all = data<CompanyRecord[]>(
      await fixture.all({ search: prefix, sortBy: 'name', sortOrder: 'asc' }).expect(200),
    );
    expect(all).toEqual([root, two, three, four]);
    expect(all.every((company) => !('children' in company))).toBe(true);
    expect(all[2]?.parent).not.toHaveProperty('parent');
    expect(all[2]?.parent).not.toHaveProperty('representatives');
    expect(
      data(await fixture.grouped({ search: prefix, sortBy: 'name', sortOrder: 'asc' }).expect(200)),
    ).toEqual({ '1': [root], '2': [two], '3': [three], '4': [four] });
    expect(data(await fixture.grouped({ search: prefix, type: 'TYPE_3' }).expect(200))).toEqual({
      '1': [],
      '2': [],
      '3': [three],
      '4': [],
    });
    expect(data(await fixture.grouped({ search: randomUUID() }).expect(200))).toEqual({
      '1': [],
      '2': [],
      '3': [],
      '4': [],
    });
  });

  it('returns over 100 rows unpaginated with deterministic group ordering and paginated total', async () => {
    const prefix = randomUUID();
    const rows = Array.from({ length: 105 }, (_value, index) =>
      companyRow({ name: `${prefix} ${String(index).padStart(3, '0')}` }),
    );
    await prisma.base.company.createMany({ data: rows });
    const query = { search: prefix, sortBy: 'name', sortOrder: 'asc' };
    const all = data<CompanyRecord[]>(await fixture.all(query).expect(200));
    expect(all).toHaveLength(105);
    expect(all.map((company) => company.id)).toEqual(rows.map((company) => company.id));
    expect(data(await fixture.grouped(query).expect(200))).toEqual({
      '1': all,
      '2': [],
      '3': [],
      '4': [],
    });
    expect(data(await fixture.list({ ...query, page: 2, limit: 1 }).expect(200))).toMatchObject({
      items: [{ id: rows[1]!.id }],
      meta: { total: 105, page: 2, limit: 1, totalPages: 105 },
    });
    expect(
      data<{ items: CompanyRecord[] }>(await fixture.list({ search: prefix }).expect(200)).items,
    ).toHaveLength(20);
  });

  it('uses identical status, parent, type and normalized name filters on every format', async () => {
    const prefix = randomUUID();
    const root = await fixture.company({ name: `${prefix} root`, status: false });
    const child = await fixture.company({
      name: `${prefix} child`,
      parentId: root.id,
      type: 'TYPE_4',
      status: false,
    });
    await fixture.company({ name: `${prefix} active` });
    const query = {
      search: `  ${prefix.toUpperCase()}  `,
      status: 'false',
      parentId: root.id,
      type: 'TYPE_4',
    };
    expect(data(await fixture.all(query).expect(200))).toEqual([child]);
    expect(data(await fixture.grouped(query).expect(200))).toEqual({
      '1': [],
      '2': [],
      '3': [],
      '4': [child],
    });
    expect(data(await fixture.list(query).expect(200))).toMatchObject({
      items: [child],
      meta: { total: 1 },
    });
    expect(
      data(await fixture.all({ search: prefix, parentId: 'null', status: 'false' }).expect(200)),
    ).toEqual([root]);
    expect(data(await fixture.all({ parentId: randomUUID() }).expect(200))).toEqual([]);
  });

  it.each([
    { page: 1 },
    { limit: 100 },
    { hierarchical: false },
    { type: '1' },
    { status: '0' },
    { status: 'False' },
    { parentId: '' },
    { parentId: 'bad' },
    { search: ' ' },
    { sortBy: 'phone' },
    { sortOrder: 'bad' },
    { deleted: 'include' },
  ])('rejects invalid or misleading unpaginated query %p', async (query) => {
    await fixture.all(query).expect(400);
    await fixture.grouped(query).expect(400);
  });

  it.each([{ page: 0 }, { limit: 101 }, { page: 'wrong' }, { limit: -1 }])(
    'validates paginated controls %p',
    async (query) => {
      await fixture.list(query).expect(400);
    },
  );

  it('soft deletes company and pivots, retains all user data, and excludes deleted companies everywhere', async () => {
    const user = await createTestUser(prisma, { roleSlug: 'user' });
    const before = await prisma.base.user.findUniqueOrThrow({ where: { id: user.id } });
    const item = await fixture.company({ representatives: [user.id] });
    expect((await fixture.remove(item.id).expect(200)).body).toMatchObject({
      success: true,
      data: null,
    });
    await fixture.get(item.id).expect(404);
    await fixture.patch(item.id, {}).expect(404);
    await fixture.remove(item.id).expect(404);
    expect(data(await fixture.all({ search: item.name }).expect(200))).toEqual([]);
    expect(data(await fixture.list({ search: item.name }).expect(200))).toMatchObject({
      meta: { total: 0 },
    });
    expect(data(await fixture.grouped({ search: item.name }).expect(200))).toEqual({
      '1': [],
      '2': [],
      '3': [],
      '4': [],
    });
    expect(
      (await prisma.base.company.findUniqueOrThrow({ where: { id: item.id } })).deletedAt,
    ).toBeInstanceOf(Date);
    expect(
      (await prisma.base.companyRepresentative.findFirstOrThrow({ where: { companyId: item.id } }))
        .deletedAt,
    ).toBeInstanceOf(Date);
    expect(await prisma.base.user.findUniqueOrThrow({ where: { id: user.id } })).toEqual(before);
    await fixture.company({ name: item.name });
  });

  it('protects parents with any nondeleted child including inactive children', async () => {
    const parent = await fixture.company();
    const child = await fixture.company({ type: 'TYPE_2', parentId: parent.id, status: false });
    expect(responseBody(await fixture.remove(parent.id).expect(409)).message).toBe(
      MESSAGES.COMPANY_HAS_CHILDREN,
    );
    await fixture.remove(child.id).expect(200);
    await fixture.remove(parent.id).expect(200);
  });

  it('distinguishes malformed UUID and unknown company errors', async () => {
    await fixture.get('bad').expect(400);
    expect((await fixture.get(randomUUID()).expect(404)).body).toMatchObject({
      code: 'NOT_FOUND',
      message: MESSAGES.COMPANY_NOT_FOUND,
    });
    await fixture.patch(randomUUID(), {}).expect(404);
    await fixture.remove(randomUUID()).expect(404);
  });

  it.each(['create', 'list', 'all', 'grouped', 'detail', 'update', 'delete'])(
    'enforces authentication and permission on %s',
    async (operation) => {
      const item = await fixture.company();
      const routes = {
        create: () => fixture.post(companyInput(), denied),
        list: () => fixture.list({}, denied),
        all: () => fixture.all({}, denied),
        grouped: () => fixture.grouped({}, denied),
        detail: () => fixture.get(item.id, denied),
        update: () => fixture.patch(item.id, {}, denied),
        delete: () => fixture.remove(item.id, denied),
      };
      await routes[operation as keyof typeof routes]().expect(403);
      const unauthenticated = {
        create: () =>
          request(app.getHttpServer() as Server)
            .post(fixture.path)
            .send(companyInput()),
        list: () => request(app.getHttpServer() as Server).get(fixture.path),
        all: () => request(app.getHttpServer() as Server).get(`${fixture.path}/all`),
        grouped: () => request(app.getHttpServer() as Server).get(`${fixture.path}/type-based`),
        detail: () => request(app.getHttpServer() as Server).get(`${fixture.path}/${item.id}`),
        update: () =>
          request(app.getHttpServer() as Server)
            .patch(`${fixture.path}/${item.id}`)
            .send({}),
        delete: () => request(app.getHttpServer() as Server).delete(`${fixture.path}/${item.id}`),
      };
      await unauthenticated[operation as keyof typeof unauthenticated]().expect(401);
    },
  );

  it('does not grant companies to admin and authorizes read-only custom grants', async () => {
    await fixture.grouped({}, admin).expect(403);
    const role = await createCustomRole(prisma, ['companies.read']);
    const token = await signAccessToken(
      app,
      (await createTestUser(prisma, { roleSlug: role.slug })).id,
    );
    const item = await fixture.company();
    await fixture.all({}, token).expect(200);
    await fixture.grouped({}, token).expect(200);
    await fixture.list({}, token).expect(200);
    await fixture.get(item.id, token).expect(200);
    await fixture.post(companyInput(), token).expect(403);
    await fixture.patch(item.id, {}, token).expect(403);
    await fixture.remove(item.id, token).expect(403);
  });

  it('applies universal soft-delete to both company models', async () => {
    const user = await createTestUser(prisma, { roleSlug: 'user' });
    const item = await fixture.company({ representatives: [user.id] });
    const link = await prisma.base.companyRepresentative.findFirstOrThrow({
      where: { companyId: item.id },
    });
    await prisma.client.companyRepresentative.delete({ where: { id: link.id } });
    expect(
      await prisma.client.companyRepresentative.findUnique({ where: { id: link.id } }),
    ).toBeNull();
    await prisma.client.company.delete({ where: { id: item.id } });
    expect(await prisma.client.company.findUnique({ where: { id: item.id } })).toBeNull();
    expect(await prisma.client.company.count({ where: { id: item.id } })).toBe(0);
  });

  it('documents seven operations, flat array and four required numeric array keys', () => {
    const doc = createSwaggerDocument(app);
    const schemas = doc.components!.schemas!;
    expect(schemas.CompanyAllEnvelopeDto).toMatchObject({
      properties: {
        data: { type: 'array', items: { $ref: '#/components/schemas/CompanyResponseDto' } },
      },
    });
    expect(schemas.CompanyTypeBasedDto).toMatchObject({
      additionalProperties: false,
      required: ['1', '2', '3', '4'],
      properties: {
        '1': { type: 'array' },
        '2': { type: 'array' },
        '3': { type: 'array' },
        '4': { type: 'array' },
      },
    });
    expect(schemas.CompanyBasicDto).toHaveProperty('required', [
      'id',
      'name',
      'type',
      'parentId',
      'phone',
      'status',
      'createdAt',
      'updatedAt',
      'deletedAt',
    ]);
    expect(schemas.CompanyBasicDto).not.toHaveProperty('properties.parent');
    expect(doc.paths['/api/v1/admin/companies/type-based']?.get).toHaveProperty(
      'x-required-permissions',
      ['companies.read'],
    );
    expect(Object.values(doc.paths).flatMap((path) => Object.keys(path))).toHaveLength(98);
  });
});
