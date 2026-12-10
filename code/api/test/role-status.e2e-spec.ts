import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { bearer, createTestUser, ensureRbac, signAccessToken } from './fixtures/auth.helper';
import { multiRoleAccount, roleWrite } from './fixtures/multi-role.factory';
import { PermissionResolver } from '@modules/rbac/permission-resolver.service';

interface Selection {
  selectionToken: string;
  roles: Array<{ id: string }>;
}
interface Tokens {
  accessToken: string;
  refreshToken: string;
  permissions: string[];
}

describe('Role activation and selected-role authorization (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);
  });
  afterAll(async () => {
    await app.close();
  });

  it('excludes disabled roles and rechecks stale selection on admin auth', async () => {
      const account = await multiRoleAccount(app, [['users.read'], ['roles.read']]);
      const http = request(app.getHttpServer() as Server);
      const path = '/api/v1/admin/auth';
      const login = await http.post(`${path}/login/password`).send(account.credentials).expect(200);
      const selectionToken = (login.body as { data: Selection }).data.selectionToken;
      await prisma.base.role.update({
        where: { id: account.roles[0]!.id },
        data: { status: false },
      });
      const fresh = await http.post(`${path}/login/password`).send(account.credentials).expect(200);
      expect((fresh.body as { data: Selection }).data.roles.map((role) => role.id)).toEqual([
        account.roles[1]!.id,
      ]);
      await http
        .post(`${path}/select-role`)
        .send({ selectionToken, roleId: account.roles[0]!.id })
        .expect(403);
      await http
        .post(`${path}/select-role`)
        .send({ selectionToken, roleId: account.roles[1]!.id })
        .expect(200);
  });

  it('invalidates selected-role access immediately and refresh recovers through explicit selection only', async () => {
    const account = await multiRoleAccount(app, [['users.read'], ['roles.read']]);
    const http = request(app.getHttpServer() as Server);
    await signAccessToken(app, account.user.id);
    const session = await prisma.base.session.findFirstOrThrow({
      where: { userId: account.user.id },
    });
    const login = await http
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    const selected = await http
      .post('/api/v1/admin/auth/select-role')
      .send({
        selectionToken: (login.body as { data: Selection }).data.selectionToken,
        roleId: account.roles[0]!.id,
      })
      .expect(200);
    const tokens = (selected.body as { data: Tokens }).data;
    await prisma.base.role.update({ where: { id: account.roles[0]!.id }, data: { status: false } });
    await http.get('/api/v1/admin/auth/me').set(bearer(tokens.accessToken)).expect(401);
    await http.get('/api/v1/admin/users').set(bearer(tokens.accessToken)).expect(401);
    expect(await app.get(PermissionResolver).getPermissionSlugs(account.roles[0]!.id)).toEqual(
      new Set(),
    );
    const recovered = await http
      .post('/api/v1/admin/auth/refresh')
      .send({ refreshToken: tokens.refreshToken })
      .expect(200);
    const recovery = (recovered.body as { data: Selection }).data;
    expect(recovery).not.toHaveProperty('accessToken');
    expect(recovery.roles.map((role) => role.id)).toEqual([account.roles[1]!.id]);
    const completed = await http
      .post('/api/v1/admin/auth/select-role')
      .send({ selectionToken: recovery.selectionToken, roleId: account.roles[1]!.id })
      .expect(200);
    const next = (completed.body as { data: Tokens }).data;
    expect(next.permissions).toEqual(['roles.read']);
    await http
      .post('/api/v1/admin/auth/switch-role')
      .set(bearer(next.accessToken))
      .send({ roleId: account.roles[0]!.id })
      .expect(403);
    await http.get('/api/v1/admin/auth/me').set(bearer(next.accessToken)).expect(200);
    // Another session cannot be rewritten while recovering this one.
    expect(await prisma.base.session.findUniqueOrThrow({ where: { id: session.id } })).toEqual(
      session,
    );
  });

  it('returns NO_USABLE_ROLES when every assigned role is disabled or deleted', async () => {
    const account = await multiRoleAccount(app);
    await prisma.base.role.update({ where: { id: account.roles[0]!.id }, data: { status: false } });
    await prisma.base.role.update({
      where: { id: account.roles[1]!.id },
      data: { deletedAt: new Date() },
    });
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(403);
    expect(response.body as unknown).toMatchObject({ success: false, code: 'NO_USABLE_ROLES' });
  });

  it('creates, lists and explicitly activates/inactivates roles through existing CRUD', async () => {
    const actor = await multiRoleAccount(app, [['roles.create', 'roles.update', 'roles.read']]);
    const authorization = bearer(await signAccessToken(app, actor.user.id));
    const http = request(app.getHttpServer() as Server);
    const created = await http
      .post('/api/v1/admin/roles')
      .set(authorization)
      .send(roleWrite())
      .expect(201);
    const role = (created.body as { data: { id: string; status: boolean; slug: string } }).data;
    expect(role.status).toBe(true);
    const disabled = await http
      .patch(`/api/v1/admin/roles/${role.id}`)
      .set(authorization)
      .send({ status: false })
      .expect(200);
    expect((disabled.body as { data: object }).data).toMatchObject({
      status: false,
      slug: role.slug,
    });
    const detail = await http.get(`/api/v1/admin/roles/${role.id}`).set(authorization).expect(200);
    expect((detail.body as { data: object }).data).toMatchObject({ status: false });
    const list = await http
      .get('/api/v1/admin/roles')
      .query({ status: false })
      .set(authorization)
      .expect(200);
    expect(
      (list.body as { data: { items: Array<{ status: boolean }> } }).data.items.every(
        (item) => item.status === false,
      ),
    ).toBe(true);
    const enabled = await http
      .patch(`/api/v1/admin/roles/${role.id}`)
      .set(authorization)
      .send({ status: true })
      .expect(200);
    expect((enabled.body as { data: object }).data).toMatchObject({ status: true });
    const inactive = await http
      .post('/api/v1/admin/roles')
      .set(authorization)
      .send(roleWrite({ status: false }))
      .expect(201);
    expect((inactive.body as { data: object }).data).toMatchObject({ status: false });
    await http.patch(`/api/v1/admin/roles/${role.id}`).send({ status: false }).expect(401);
    const reader = await multiRoleAccount(app, [['roles.read']]);
    await http
      .patch(`/api/v1/admin/roles/${role.id}`)
      .set(bearer(await signAccessToken(app, reader.user.id)))
      .send({ status: false })
      .expect(403);
  });

  it.each([null, 'false', 0])('rejects a non-boolean role status (%#)', async (status) => {
    const actor = await multiRoleAccount(app, [['roles.create', 'roles.update']]);
    const authorization = bearer(await signAccessToken(app, actor.user.id));
    const http = request(app.getHttpServer() as Server);
    await http
      .post('/api/v1/admin/roles')
      .set(authorization)
      .send({ ...roleWrite(), status })
      .expect(400);
    await http
      .patch(`/api/v1/admin/roles/${actor.roles[0]!.id}`)
      .set(authorization)
      .send({ status })
      .expect(400);
  });

  it('refuses to deactivate the system role of active superadmins', async () => {
    const superadmin = await createTestUser(prisma, { roleSlug: 'super-admin' });
    const actor = await multiRoleAccount(app, [['roles.update']]);
    const response = await request(app.getHttpServer() as Server)
      .patch(`/api/v1/admin/roles/${superadmin.roleId}`)
      .set(bearer(await signAccessToken(app, actor.user.id)))
      .send({ status: false })
      .expect(403);
    expect(response.body as unknown).toMatchObject({
      success: false,
      code: 'LAST_ACTIVE_SUPER_ADMIN',
    });
    expect(
      (await prisma.base.role.findUniqueOrThrow({ where: { id: superadmin.roleId } })).status,
    ).toBe(true);
  });
});
