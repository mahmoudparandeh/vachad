import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { USER_ROLE_SLUG } from '@common/constants/rbac.constants';
import type { PermissionListResponseEnvelopeDto } from '@modules/rbac/dto/permission-response.dto';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import {
  bearer,
  createCustomRole,
  createTestUser,
  ensureRbac,
  signAccessToken,
} from './fixtures/auth.helper';
import {
  permissionBatchFactory,
  permissionResponseFactory,
  permissionRowFactory,
} from './fixtures/permission.factory';

describe('GET /api/v1/admin/permissions complete collection', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let reader: string;
  let denied: string;
  const server = () => app.getHttpServer() as Server;

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);
    const role = await createCustomRole(prisma, ['permissions.read']);
    reader = await signAccessToken(app, (await createTestUser(prisma, { roleSlug: role.slug })).id);
    denied = await signAccessToken(
      app,
      (await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG })).id,
    );
  });
  afterAll(async () => {
    await app.close();
  });

  it('returns all live permissions in the standard envelope without pagination wrappers', async () => {
    const expected = await prisma.base.permission.findMany({
      where: { deletedAt: null },
      orderBy: { slug: 'asc' },
    });

    const response = await request(server())
      .get('/api/v1/admin/permissions')
      .set(bearer(reader))
      .expect(200);
    const body = response.body as PermissionListResponseEnvelopeDto;

    expect(expected.length).toBeGreaterThan(20);
    expect(body.success).toBe(true);
    expect(typeof body.message).toBe('string');
    expect(body.data).toEqual(expected.map(permissionResponseFactory));
    expect(body.data).not.toHaveProperty('items');
    expect(body.data).not.toHaveProperty('meta');
    expect(body).not.toHaveProperty('meta');
  });

  it('returns more than the former maximum page size with case-insensitive search and excludes deleted matches', async () => {
    const { prefix, rows } = permissionBatchFactory(105);
    const deleted = permissionRowFactory({
      name: `${prefix} deleted`,
      slug: `${prefix}-deleted`,
      deletedAt: new Date(),
    });
    await prisma.base.permission.createMany({ data: [...rows].reverse().concat(deleted) });
    const expected = await prisma.base.permission.findMany({
      where: { slug: { startsWith: prefix }, deletedAt: null },
      orderBy: { slug: 'asc' },
    });

    const response = await request(server())
      .get('/api/v1/admin/permissions')
      .query({ search: ` ${prefix.toUpperCase()} ` })
      .set(bearer(reader))
      .expect(200);

    expect((response.body as PermissionListResponseEnvelopeDto).data).toEqual(
      expected.map(permissionResponseFactory),
    );
    expect((response.body as PermissionListResponseEnvelopeDto).data).toHaveLength(105);
  });

  it('searches permission names independently of slugs and returns an empty array for no matches', async () => {
    const input = permissionRowFactory();
    const row = await prisma.base.permission.create({ data: input });

    const match = await request(server())
      .get('/api/v1/admin/permissions')
      .query({ search: row.name })
      .set(bearer(reader))
      .expect(200);
    const empty = await request(server())
      .get('/api/v1/admin/permissions')
      .query({ search: `absent-${row.id}` })
      .set(bearer(reader))
      .expect(200);

    expect((match.body as PermissionListResponseEnvelopeDto).data).toEqual([
      permissionResponseFactory(row),
    ]);
    expect((empty.body as PermissionListResponseEnvelopeDto).data).toEqual([]);
  });

  it.each([{ page: 1 }, { limit: 100 }, { page: 2, limit: 10 }])(
    'rejects removed pagination controls %p',
    async (query) => {
      await request(server())
        .get('/api/v1/admin/permissions')
        .query(query)
        .set(bearer(reader))
        .expect(400);
    },
  );

  it('rejects unauthenticated permission listing', async () => {
    await request(server()).get('/api/v1/admin/permissions').expect(401);
  });

  it('rejects callers without permissions.read', async () => {
    await request(server()).get('/api/v1/admin/permissions').set(bearer(denied)).expect(403);
  });

  it('stops granting access as soon as the reader grant is soft deleted', async () => {
    const role = await createCustomRole(prisma, ['permissions.read']);
    const identity = await createTestUser(prisma, { roleSlug: role.slug });
    const token = await signAccessToken(app, identity.id);
    await request(server()).get('/api/v1/admin/permissions').set(bearer(token)).expect(200);
    await prisma.base.rolePermission.updateMany({
      where: { roleId: role.id },
      data: { deletedAt: new Date() },
    });

    await request(server()).get('/api/v1/admin/permissions').set(bearer(token)).expect(403);
  });
});
