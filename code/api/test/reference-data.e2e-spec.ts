import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ThrottleConfig } from '@config/configuration';
import request from 'supertest';

import {
  ADMIN_ROLE_SLUG,
  SUPER_ADMIN_ROLE_SLUG,
  USER_ROLE_SLUG,
} from '@common/constants/rbac.constants';
import { MESSAGES } from '@common/constants/messages.fa';
import { UserStatus } from '@/generated/prisma/enums';
import { Prisma } from '@/generated/prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import {
  createCustomRole,
  createTestUser,
  ensureRbac,
  signAccessToken,
} from './fixtures/auth.helper';
import {
  ReferenceFixture,
  referenceBatch,
  referenceInput,
  referencePermissionData,
  referenceRow,
  type ReferenceCollection,
  type ReferenceEnvelope,
} from './fixtures/reference.factory';
import type { ReferenceModel } from '@modules/reference-data/reference.service';

const resources: Array<[string, ReferenceModel, string]> = [
  ['cities', 'city', 'units'],
  ['units', 'unit', 'positions'],
  ['positions', 'position', 'fields'],
  ['fields', 'field', 'cities'],
];

describe.each(resources)(
  '%s reference data HTTP/database contract',
  (resource, model, otherResource) => {
    let app: INestApplication;
    let prisma: PrismaService;
    let fixture: ReferenceFixture;
    let denied: string;
    let admin: string;
    let base: PrismaService['base']['city'];
    let normal: PrismaService['base']['city'];

    beforeAll(async () => {
      app = await createTestApp();
      // This suite deliberately makes hundreds of contract requests per app.
      // Keep the real guard enabled; increase only this app's test request budget.
      app.get(ConfigService).getOrThrow<ThrottleConfig>('throttle').limit = 10000;
      prisma = app.get(PrismaService);
      base = prisma.base[model] as PrismaService['base']['city'];
      normal = prisma.client[model] as unknown as PrismaService['base']['city'];
      await ensureRbac(prisma);
      const actor = await createTestUser(prisma, { roleSlug: SUPER_ADMIN_ROLE_SLUG });
      fixture = new ReferenceFixture(app, resource, await signAccessToken(app, actor.id));
      denied = await signAccessToken(
        app,
        (await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG })).id,
      );
      admin = await signAccessToken(
        app,
        (await createTestUser(prisma, { roleSlug: ADMIN_ROLE_SLUG })).id,
      );
    });

    afterAll(async () => {
      await app.close();
    });

    it('creates normalized names with independent UUID records and safe defaults', async () => {
      const input = referenceInput();
      const created = await fixture.create({ name: ` \t${input.name} \n` });
      expect(created).toMatchObject({ name: input.name, status: true, parentId: null });
      expect(created.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(created).not.toHaveProperty('deletedAt');
      expect(created).not.toHaveProperty('parent');
    });

    it('reads and patches an existing record including explicit false', async () => {
      const created = await fixture.create();
      expect((await fixture.get(created.id).expect(200)).body).toMatchObject({
        success: true,
        data: created,
      });
      const input = referenceInput({ status: false });
      const changed = await fixture
        .patch(created.id, { ...input, name: `  ${input.name}  ` })
        .expect(200);
      expect(changed.body).toMatchObject({
        data: { id: created.id, name: input.name, status: false },
      });
    });

    it.each(['', '   ', '\t\n\u00a0\u2003\ufeff'])(
      'rejects the empty or whitespace name %p',
      async (name) => {
        expect((await fixture.post(referenceInput({ name })).expect(400)).body).toMatchObject({
          success: false,
          code: 'VALIDATION_ERROR',
        });
      },
    );

    it.each([
      { name: null },
      { status: null },
      { status: 'false' },
      { parentId: 'bad' },
      { extra: true },
    ])('rejects invalid create fields %p', async (values) => {
      await fixture.post({ ...referenceInput(), ...values }).expect(400);
    });

    it.each([
      { name: '  ' },
      { name: null },
      { status: null },
      { status: 'false' },
      { parentId: 'bad' },
      { extra: true },
    ])('rejects invalid update fields %p', async (values) => {
      const item = await fixture.create();
      await fixture.patch(item.id, values).expect(400);
    });

    it.each(['not-a-uuid', 'all-wrong'])(
      'distinguishes malformed route UUID %s from a missing record',
      async (id) => {
        expect((await fixture.get(id).expect(400)).body).toMatchObject({ code: 'BAD_REQUEST' });
        expect((await fixture.get(randomUUID()).expect(404)).body).toMatchObject({
          code: 'NOT_FOUND',
        });
      },
    );

    it.each(['bad', '', '0', '1', 'False'])(
      'rejects invalid status query %p rather than coercing it',
      async (status) => {
        await fixture.all({ status }).expect(400);
        await fixture.list({ status }).expect(400);
      },
    );

    it.each([
      { parentId: 'bad' },
      { parentId: '' },
      { hierarchical: '0' },
      { search: '  ' },
      { sortBy: 'status' },
      { sortOrder: 'wrong' },
    ])('rejects invalid filters %p', async (query) => {
      await fixture.all(query).expect(400);
      await fixture.list(query).expect(400);
    });

    it.each([{ page: 1 }, { limit: 100 }, { page: 1, limit: 10 }])(
      'rejects pagination fields on all %p',
      async (query) => {
        await fixture.all(query).expect(400);
      },
    );

    it.each([{ page: 0 }, { limit: 101 }, { page: 'wrong' }, { limit: -1 }])(
      'validates pagination on the paginated endpoint %p',
      async (query) => {
        await fixture.list(query).expect(400);
      },
    );

    it('separates status true and false filters without Boolean string coercion', async () => {
      const prefix = randomUUID();
      const active = await fixture.create({ name: `${prefix} active` });
      const inactive = await fixture.create({ name: `${prefix} inactive`, status: false });
      expect(
        (await fixture.all({ search: prefix, status: 'false' }).expect(200)).body,
      ).toMatchObject({ data: { items: [inactive] } });
      expect(
        (await fixture.list({ search: prefix, status: 'true' }).expect(200)).body,
      ).toMatchObject({ data: { items: [active], meta: { total: 1 } } });
    });

    it('supports search normalization, deterministic name sorting and pagination with consistent counts', async () => {
      const { prefix, rows } = await referenceBatch(prisma, model, 3);
      const response = await fixture
        .list({ search: `  ${prefix}  `, sortBy: 'name', sortOrder: 'asc', page: 2, limit: 1 })
        .expect(200);
      expect(response.body).toMatchObject({
        data: {
          items: [{ id: rows[1]!.id }],
          meta: { total: 3, page: 2, limit: 1, totalPages: 3 },
        },
      });
      expect(
        (
          await fixture
            .all({ search: prefix.toUpperCase(), sortBy: 'name', sortOrder: 'desc' })
            .expect(200)
        ).body,
      ).toMatchObject({
        data: { items: [{ id: rows[2]!.id }, { id: rows[1]!.id }, { id: rows[0]!.id }] },
      });
    });

    it('sorts by creation time and returns empty pages without losing the total', async () => {
      const prefix = randomUUID();
      const older = referenceRow({
        name: `${prefix} old`,
        createdAt: new Date('2025-01-01T00:00:00Z'),
      });
      const newer = referenceRow({
        name: `${prefix} new`,
        createdAt: new Date('2026-01-01T00:00:00Z'),
      });
      await base.createMany({ data: [older, newer] });
      expect(
        (await fixture.all({ search: prefix, sortBy: 'createdAt', sortOrder: 'desc' }).expect(200))
          .body,
      ).toMatchObject({ data: { items: [{ id: newer.id }, { id: older.id }] } });
      expect(
        (await fixture.list({ search: prefix, page: 3, limit: 1 }).expect(200)).body,
      ).toMatchObject({ data: { items: [], meta: { total: 2, page: 3 } } });
    });

    it('returns over the maximum page size on all without pagination inputs or metadata', async () => {
      const { prefix } = await referenceBatch(prisma, model, 105);
      const all = (await fixture.all({ search: prefix }).expect(200))
        .body as ReferenceEnvelope<ReferenceCollection>;
      expect(all.data.items).toHaveLength(105);
      expect(all.data).not.toHaveProperty('meta');
      const list = (await fixture.list({ search: prefix }).expect(200))
        .body as ReferenceEnvelope<ReferenceCollection>;
      expect(list.data.items).toHaveLength(20);
      expect(list.data.meta).toMatchObject({ total: 105, limit: 20 });
      expect(
        (
          (await fixture.all({ search: prefix, hierarchical: 'true' }).expect(200))
            .body as ReferenceEnvelope<ReferenceCollection>
        ).data.items,
      ).toHaveLength(105);
    });

    it('builds arbitrary multiple levels and filters direct children and roots safely', async () => {
      const { prefix, root, child, grandchild } = await fixture.tree();
      const forest: unknown = (
        await fixture.all({ search: prefix, hierarchical: 'true' }).expect(200)
      ).body;
      expect(forest).toMatchObject({
        data: {
          items: [
            {
              id: root.id,
              children: [{ id: child.id, children: [{ id: grandchild.id, children: [] }] }],
            },
          ],
        },
      });
      expect(
        (await fixture.all({ search: prefix, parentId: 'null' }).expect(200)).body,
      ).toMatchObject({ data: { items: [root] } });
      expect(
        (await fixture.list({ search: prefix, parentId: root.id }).expect(200)).body,
      ).toMatchObject({ data: { items: [child], meta: { total: 1 } } });
      expect((await fixture.all({ parentId: randomUUID() }).expect(200)).body).toMatchObject({
        data: { items: [] },
      });
    });

    it('promotes matching children to forest roots without importing excluded parents or siblings', async () => {
      const { child, grandchild } = await fixture.tree();
      const result = await fixture.all({ search: child.name, hierarchical: 'true' }).expect(200);
      expect(result.body).toMatchObject({ data: { items: [{ ...child, children: [] }] } });
      const direct = await fixture.all({ parentId: child.id, hierarchical: 'true' }).expect(200);
      expect(direct.body).toMatchObject({ data: { items: [{ ...grandchild, children: [] }] } });
    });

    it('keeps nested matching descendants while omitting a filtered ancestor', async () => {
      const root = await fixture.create();
      const prefix = randomUUID();
      const child = await fixture.create({ name: `${prefix} A`, parentId: root.id });
      const grandchild = await fixture.create({ name: `${prefix} B`, parentId: child.id });
      expect(
        (await fixture.all({ search: prefix, hierarchical: true }).expect(200)).body,
      ).toMatchObject({
        data: { items: [{ id: child.id, children: [{ id: grandchild.id, children: [] }] }] },
      });
    });

    it('pages matching records before building a forest and counts records rather than roots', async () => {
      const { prefix, child, grandchild } = await fixture.tree();
      const result = await fixture
        .list({ search: prefix, hierarchical: true, sortBy: 'name', sortOrder: 'asc', limit: 2 })
        .expect(200);
      expect(result.body).toMatchObject({
        data: {
          items: [{ id: child.id, children: [{ id: grandchild.id }] }],
          meta: { total: 3, limit: 2, totalPages: 2 },
        },
      });
    });

    it('rejects self and descendant reparent cycles across multiple levels', async () => {
      const { root, grandchild } = await fixture.tree();
      expect((await fixture.patch(root.id, { parentId: root.id }).expect(400)).body).toMatchObject({
        message: MESSAGES.REFERENCE_CYCLE,
      });
      expect(
        (await fixture.patch(root.id, { parentId: grandchild.id }).expect(400)).body,
      ).toMatchObject({ message: MESSAGES.REFERENCE_CYCLE });
      expect((await fixture.get(root.id).expect(200)).body).toMatchObject({
        data: { parentId: null },
      });
    });

    it('allows moving a subtree to another valid parent and back to root', async () => {
      const { child, grandchild } = await fixture.tree();
      const other = await fixture.create();
      expect(
        (await fixture.patch(child.id, { parentId: other.id }).expect(200)).body,
      ).toMatchObject({ data: { parentId: other.id } });
      expect((await fixture.patch(child.id, { parentId: null }).expect(200)).body).toMatchObject({
        data: { parentId: null },
      });
      expect((await fixture.get(grandchild.id).expect(200)).body).toMatchObject({
        data: { parentId: child.id },
      });
    });

    it('rejects duplicate normalized root and sibling names but allows different parents', async () => {
      const name = `Mixed ${randomUUID()}`;
      const root = await fixture.create({ name });
      const duplicateRoot = await fixture
        .post(referenceInput({ name: `  ${name.toUpperCase().replace(' ', '\t\t')}  ` }))
        .expect(409);
      expect(duplicateRoot.body).toMatchObject({ message: MESSAGES.REFERENCE_NAME_EXISTS });
      await fixture.create({ name, parentId: root.id });
      const duplicateSibling = await fixture
        .post(referenceInput({ name: name.toLowerCase(), parentId: root.id }))
        .expect(409);
      expect(duplicateSibling.body).toMatchObject({ message: MESSAGES.REFERENCE_NAME_EXISTS });
      const another = await fixture.create();
      await fixture.create({ name, parentId: another.id });
    });

    it('enforces sibling and root uniqueness on rename and move', async () => {
      const root = await fixture.create();
      const other = await fixture.create();
      const first = await fixture.create({ parentId: root.id });
      const second = await fixture.create({ parentId: root.id });
      await fixture.patch(second.id, { name: first.name }).expect(409);
      const same = await fixture.create({ name: first.name, parentId: other.id });
      await fixture.patch(same.id, { parentId: root.id }).expect(409);
      await fixture.patch(first.id, { name: root.name, parentId: null }).expect(409);
    });

    it('protects concurrent normalized duplicate root and child requests', async () => {
      const input = referenceInput();
      const roots = await Promise.all([
        fixture.post(input),
        fixture.post({ ...input, name: `  ${input.name}  ` }),
      ]);
      expect(roots.map((result) => result.status).sort()).toEqual([201, 409]);
      expect(roots.find((result) => result.status === 409)?.body).toMatchObject({
        message: MESSAGES.REFERENCE_NAME_EXISTS,
      });
      const parent = await fixture.create();
      const childInput = referenceInput({ parentId: parent.id });
      const children = await Promise.all([fixture.post(childInput), fixture.post(childInput)]);
      expect(children.map((result) => result.status).sort()).toEqual([201, 409]);
    });

    it('enforces normalized uniqueness in PostgreSQL even when bypassing the service lock', async () => {
      const input = referenceRow({ name: `Db ${randomUUID()}` });
      const results = await Promise.allSettled([
        base.create({ data: input }),
        base.create({
          data: referenceRow({
            name: `\u00a0${input.name.toUpperCase().replace(' ', '\u2003')}\ufeff`,
          }),
        }),
      ]);
      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      expect(results.filter((result) => result.status === 'rejected')).toMatchObject([
        { reason: { code: 'P2002' } },
      ]);
    });

    it('serializes conflicting concurrent reparenting without committing a cycle', async () => {
      const a = await fixture.create();
      const b = await fixture.create();
      const results = await Promise.all([
        fixture.patch(a.id, { parentId: b.id }),
        fixture.patch(b.id, { parentId: a.id }),
      ]);
      expect(results.map((result) => result.status).sort()).toEqual([200, 400]);
      const rows = await base.findMany({ where: { id: { in: [a.id, b.id] }, deletedAt: null } });
      expect(rows.filter((row) => row.parentId === null)).toHaveLength(1);
    });

    it('rejects unknown, deleted and cross-resource parents using the safe same-entity error', async () => {
      const deleted = await fixture.create();
      await fixture.remove(deleted.id).expect(200);
      const other = await new ReferenceFixture(app, otherResource, fixture.token).create();
      const errors = await Promise.all([
        fixture.post(referenceInput({ parentId: randomUUID() })),
        fixture.post(referenceInput({ parentId: deleted.id })),
        fixture.post(referenceInput({ parentId: other.id })),
      ]);
      expect(errors.map((result) => result.status)).toEqual([400, 400, 400]);
      expect(errors.map((result) => (result.body as { message: string }).message)).toEqual([
        MESSAGES.REFERENCE_PARENT_NOT_FOUND,
        MESSAGES.REFERENCE_PARENT_NOT_FOUND,
        MESSAGES.REFERENCE_PARENT_NOT_FOUND,
      ]);
      const child = await fixture.create();
      await fixture.patch(child.id, { parentId: other.id }).expect(400);
      await fixture.patch(child.id, { parentId: deleted.id }).expect(400);
    });

    it('rejects active create, move and activation under an inactive parent', async () => {
      const inactive = await fixture.create({ status: false });
      await fixture.post(referenceInput({ parentId: inactive.id })).expect(409);
      const active = await fixture.create();
      await fixture.patch(active.id, { parentId: inactive.id }).expect(409);
      const child = await fixture.create({ parentId: inactive.id, status: false });
      await fixture.patch(child.id, { status: true }).expect(409);
      await fixture.patch(active.id, { parentId: inactive.id, status: false }).expect(200);
      await fixture.patch(child.id, { parentId: null, status: true }).expect(200);
    });

    it('rejects deactivation with active children and deletion with any nondeleted children', async () => {
      const parent = await fixture.create();
      const child = await fixture.create({ parentId: parent.id });
      expect((await fixture.patch(parent.id, { status: false }).expect(409)).body).toMatchObject({
        message: MESSAGES.REFERENCE_HAS_ACTIVE_CHILDREN,
      });
      await fixture.patch(child.id, { status: false }).expect(200);
      await fixture.patch(parent.id, { status: false }).expect(200);
      expect((await fixture.remove(parent.id).expect(409)).body).toMatchObject({
        message: MESSAGES.REFERENCE_HAS_CHILDREN,
      });
      await fixture.remove(child.id).expect(200);
      await fixture.remove(parent.id).expect(200);
    });

    it('serializes concurrent child creation and parent deactivation', async () => {
      const parent = await fixture.create();
      const results = await Promise.all([
        fixture.post(referenceInput({ parentId: parent.id })),
        fixture.patch(parent.id, { status: false }),
      ]);
      expect(results.filter((result) => result.status === 409)).toHaveLength(1);
      const storedParent = await base.findUniqueOrThrow({ where: { id: parent.id } });
      const activeChildren = await base.count({
        where: { parentId: parent.id, status: true, deletedAt: null },
      });
      expect(storedParent.status || activeChildren === 0).toBe(true);
    });

    it('soft deletes only a leaf, excludes it from record/list/all/count and reserves its name', async () => {
      const item = await fixture.create();
      expect((await fixture.remove(item.id).expect(200)).body).toMatchObject({
        success: true,
        data: null,
      });
      await fixture.get(item.id).expect(404);
      await fixture.patch(item.id, { name: referenceInput().name }).expect(404);
      await fixture.remove(item.id).expect(404);
      expect((await fixture.list({ search: item.name }).expect(200)).body).toMatchObject({
        data: { items: [], meta: { total: 0 } },
      });
      expect(
        (await fixture.all({ search: item.name, hierarchical: true }).expect(200)).body,
      ).toMatchObject({ data: { items: [] } });
      expect((await base.findUniqueOrThrow({ where: { id: item.id } })).deletedAt).toBeInstanceOf(
        Date,
      );
      await fixture.post(referenceInput({ name: item.name })).expect(409);
    });

    it('applies the universal soft-delete extension to every new model', async () => {
      const item = await fixture.create();
      await normal.delete({ where: { id: item.id } });
      expect(await normal.findUnique({ where: { id: item.id } })).toBeNull();
      expect(await normal.findMany({ where: { id: item.id } })).toEqual([]);
      expect(await normal.count({ where: { id: item.id } })).toBe(0);
      expect(await normal.updateMany({ where: { id: item.id }, data: { status: false } })).toEqual({
        count: 0,
      });
    });

    it('never loads retained deleted parent data through relation includes', async () => {
      const parent = await fixture.create();
      const child = await fixture.create({ parentId: parent.id });
      // Simulates an external privileged writer violating application policy.
      await base.update({ where: { id: parent.id }, data: { deletedAt: new Date() } });
      expect((await fixture.get(child.id).expect(200)).body).toMatchObject({
        data: { parentId: parent.id },
      });
      const response = await fixture.all({ parentId: parent.id, hierarchical: true }).expect(200);
      expect(response.body).toMatchObject({ data: { items: [{ id: child.id, children: [] }] } });
      expect(JSON.stringify(response.body)).not.toContain(parent.name);
    });

    it.each(['create', 'read', 'update', 'delete', 'all', 'list'])(
      'guards %s against unauthenticated and unprivileged identities',
      async (operation) => {
        const item = await fixture.create();
        const requests = {
          create: () => fixture.post(referenceInput(), denied),
          read: () => fixture.get(item.id, denied),
          update: () => fixture.patch(item.id, { status: false }, denied),
          delete: () => fixture.remove(item.id, denied),
          all: () => fixture.all({}, denied),
          list: () => fixture.list({}, denied),
        };
        await requests[operation as keyof typeof requests]().expect(403);
        await request(app.getHttpServer() as Server)
          .get(`${fixture.path}/all`)
          .expect(401);
      },
    );

    it('does not silently grant the new permissions to the existing admin role', async () => {
      await fixture.all({}, admin).expect(403);
    });

    it('allows a custom read grant and denies its write routes', async () => {
      const role = await createCustomRole(prisma, [`${resource}.read`]);
      const reader = await createTestUser(prisma, { roleSlug: role.slug });
      const token = await signAccessToken(app, reader.id);
      const item = await fixture.create();
      await fixture.all({}, token).expect(200);
      await fixture.list({}, token).expect(200);
      await fixture.get(item.id, token).expect(200);
      await fixture.post(referenceInput(), token).expect(403);
      await fixture.patch(item.id, { status: false }, token).expect(403);
      await fixture.remove(item.id, token).expect(403);
    });

    it.each(['inactive', 'deleted-user', 'deleted-role', 'deleted-permission', 'deleted-grant'])(
      'rejects an identity with %s state despite its signed token',
      async (state) => {
        const role = await createCustomRole(prisma, [`${resource}.read`]);
        const identity = await createTestUser(prisma, { roleSlug: role.slug });
        const token = await signAccessToken(app, identity.id);
        const actions = {
          inactive: () =>
            prisma.base.user.update({
              where: { id: identity.id },
              data: { status: UserStatus.INACTIVE },
            }),
          'deleted-user': () =>
            prisma.base.user.update({
              where: { id: identity.id },
              data: { deletedAt: new Date() },
            }),
          'deleted-role': () =>
            prisma.base.role.update({ where: { id: role.id }, data: { deletedAt: new Date() } }),
          'deleted-permission': async () => {
            const permission = await prisma.base.permission.create({
              data: referencePermissionData(),
            });
            await prisma.base.rolePermission.updateMany({
              where: { roleId: role.id },
              data: { deletedAt: new Date() },
            });
            await prisma.base.rolePermission.create({
              data: { roleId: role.id, permissionId: permission.id },
            });
          },
          'deleted-grant': () =>
            prisma.base.rolePermission.updateMany({
              where: { roleId: role.id },
              data: { deletedAt: new Date() },
            }),
        };
        await actions[state as keyof typeof actions]();
        const status = ['inactive', 'deleted-user', 'deleted-role'].includes(state) ? 401 : 403;
        await fixture.all({}, token).expect(status);
      },
    );

    it('honors SUPER_ADMIN database grants without a role-name bypass', async () => {
      const role = await prisma.base.role.findUniqueOrThrow({
        where: { slug: SUPER_ADMIN_ROLE_SLUG },
      });
      const permission = await prisma.base.permission.findUniqueOrThrow({
        where: { slug: `${resource}.read` },
      });
      const grant = await prisma.base.rolePermission.findUniqueOrThrow({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
      });
      await prisma.base.rolePermission.update({
        where: { id: grant.id },
        data: { deletedAt: new Date() },
      });
      try {
        await fixture.all().expect(403);
      } finally {
        await prisma.base.rolePermission.update({
          where: { id: grant.id },
          data: { deletedAt: null },
        });
      }
    });

    it('has separate restrictive self foreign keys, indexes and check constraints', async () => {
      const table = resource;
      const indexes = await prisma.base.$queryRaw<Array<{ indexname: string }>>(
        Prisma.sql`SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = ${table}`,
      );
      expect(indexes.map((index) => index.indexname)).toEqual(
        expect.arrayContaining([
          `${table}_name_idx`,
          `${table}_parent_id_idx`,
          `${table}_status_idx`,
          `${table}_deleted_at_idx`,
          `${table}_root_name_key`,
          `${table}_sibling_name_key`,
        ]),
      );
      const constraints = await prisma.base.$queryRaw<
        Array<{ conname: string; contype: string; confdeltype: string | null }>
      >(
        Prisma.sql`SELECT conname, contype::text, confdeltype::text FROM pg_constraint WHERE conrelid = ${table}::regclass`,
      );
      expect(constraints).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ conname: `${table}_pkey`, contype: 'p' }),
          expect.objectContaining({
            conname: `${table}_parent_id_fkey`,
            contype: 'f',
            confdeltype: 'r',
          }),
          expect.objectContaining({ conname: `${table}_name_nonempty_check`, contype: 'c' }),
          expect.objectContaining({ conname: `${table}_not_self_parent_check`, contype: 'c' }),
        ]),
      );
    });
  },
);
