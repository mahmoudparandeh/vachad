import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { bearer, completeAdminRole, ensureRbac } from './fixtures/auth.helper';
import { multiRoleAccount } from './fixtures/multi-role.factory';
import { personInput } from './fixtures/identity.factory';
import { PERMISSIONS } from '@common/constants/rbac.constants';

describe('Multi-role user administration', () => {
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
  const http = () => request(app.getHttpServer() as Server);
  async function actor() {
    const account = await multiRoleAccount(app, [Object.values(PERMISSIONS)]);
    const login = await http()
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    const tokens = await completeAdminRole(
      app,
      (login.body as { data: unknown }).data,
      account.roles[0]!.id,
    );
    return { ...account, tokens };
  }

  it('creates multiple assignments, rejects duplicate/ambiguous inputs, and returns only a roles array', async () => {
    const admin = await actor();
    const target = await multiRoleAccount(app);
    const roleIds = target.roles.map((role) => role.id);
    const identity = personInput();
    await http()
      .post('/api/v1/admin/users')
      .set(bearer(admin.tokens.accessToken))
      .send({ person: identity, user: { roleIds: [roleIds[0], roleIds[0]] } })
      .expect(400);
    await http()
      .post('/api/v1/admin/users')
      .set(bearer(admin.tokens.accessToken))
      .send({ person: identity, user: { roleIds, roleId: roleIds[0] } })
      .expect(400);
    expect(await prisma.base.person.count({ where: { nationalCode: identity.nationalCode } })).toBe(
      0,
    );
    const created = await http()
      .post('/api/v1/admin/users')
      .set(bearer(admin.tokens.accessToken))
      .send({ person: identity, user: { roleIds } })
      .expect(201);
    const data = (created.body as { data: { id: string; roles: Array<{ id: string }> } }).data;
    expect(data.roles.map((role) => role.id).sort()).toEqual([...roleIds].sort());
    expect(data).not.toHaveProperty('role');
    expect(data).not.toHaveProperty('roleId');
    expect(await prisma.base.userRole.count({ where: { userId: data.id, deletedAt: null } })).toBe(
      2,
    );
  });

  it('preserves omitted and unchanged links exactly, soft deletes removed links, and reactivates the original row', async () => {
    const admin = await actor();
    const target = await multiRoleAccount(app);
    const where = { userId: target.user.id };
    const original = await prisma.base.userRole.findMany({ where, orderBy: { id: 'asc' } });
    await http()
      .patch(`/api/v1/admin/users/${target.user.id}`)
      .set(bearer(admin.tokens.accessToken))
      .send({ user: {} })
      .expect(200);
    expect(await prisma.base.userRole.findMany({ where, orderBy: { id: 'asc' } })).toEqual(
      original,
    );
    await http()
      .patch(`/api/v1/admin/users/${target.user.id}`)
      .set(bearer(admin.tokens.accessToken))
      .send({ user: { roleIds: target.roles.map((role) => role.id) } })
      .expect(200);
    expect(await prisma.base.userRole.findMany({ where, orderBy: { id: 'asc' } })).toEqual(
      original,
    );
    await http()
      .patch(`/api/v1/admin/users/${target.user.id}`)
      .set(bearer(admin.tokens.accessToken))
      .send({ user: { roleIds: [] } })
      .expect(200);
    expect(await prisma.base.userRole.count({ where: { ...where, deletedAt: null } })).toBe(0);
    await http()
      .patch(`/api/v1/admin/users/${target.user.id}`)
      .set(bearer(admin.tokens.accessToken))
      .send({ user: { roleIds: target.roles.map((role) => role.id) } })
      .expect(200);
    const reactivated = await prisma.base.userRole.findMany({ where, orderBy: { id: 'asc' } });
    expect(
      reactivated.map((link) => ({
        id: link.id,
        createdAt: link.createdAt,
        deletedAt: link.deletedAt,
      })),
    ).toEqual(
      original.map((link) => ({ id: link.id, createdAt: link.createdAt, deletedAt: null })),
    );
  });

  it('does not borrow assignment authority from a second, unselected role', async () => {
    const account = await multiRoleAccount(app, [
      ['users.create', 'persons.read', 'persons.create'],
      ['permissions.assign'],
    ]);
    const target = await multiRoleAccount(app, [['users.read']]);
    const login = await http()
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    const tokens = await completeAdminRole(
      app,
      (login.body as { data: unknown }).data,
      account.roles[0]!.id,
    );
    await http()
      .post('/api/v1/admin/users')
      .set(bearer(tokens.accessToken))
      .send({ person: personInput(), user: { roleIds: [target.roles[0]!.id] } })
      .expect(403);
  });

  it('blocks a password login when no usable assigned roles remain', async () => {
    const account = await multiRoleAccount(app);
    await prisma.base.userRole.updateMany({
      where: { userId: account.user.id },
      data: { deletedAt: new Date() },
    });
    const response = await http()
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(403);
    expect(response.body as unknown).toMatchObject({ code: 'NO_USABLE_ROLES' });
    expect(await prisma.base.session.count({ where: { userId: account.user.id } })).toBe(0);
    expect(await prisma.base.authChallenge.count({ where: { userId: account.user.id } })).toBe(0);
  });
});
