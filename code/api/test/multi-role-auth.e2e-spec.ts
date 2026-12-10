import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '@/prisma/prisma.service';
import { PasswordService } from '@modules/auth/password.service';
import { createTestApp } from './create-test-app';
import { createTestUser, ensureRbac } from './fixtures/auth.helper';
import { bearer } from './fixtures/auth.helper';
import { multiRoleAccount } from './fixtures/multi-role.factory';

interface Selection {
  selectionToken: string;
  roles: Array<{ id: string }>;
}
interface Tokens {
  accessToken: string;
  refreshToken: string;
}

describe('Mandatory admin role selection (e2e)', () => {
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

  it('returns only freshly resolved selected-role permissions under admin auth', async () => {
      const account = await multiRoleAccount(app, [['users.read', 'users.update'], ['roles.read']]);
      const http = request(app.getHttpServer() as Server);
      const path = '/api/v1/admin/auth';
      const login = await http.post(`${path}/login/password`).send(account.credentials).expect(200);
      await prisma.base.rolePermission.updateMany({
        where: { roleId: account.roles[0]!.id, permission: { slug: 'users.update' } },
        data: { deletedAt: new Date() },
      });
      const selected = await http
        .post(`${path}/select-role`)
        .send({
          selectionToken: (login.body as { data: Selection }).data.selectionToken,
          roleId: account.roles[0]!.id,
        })
        .expect(200);
      expect((selected.body as { data: object }).data).toMatchObject({
        authenticated: true,
        activeRole: { id: account.roles[0]!.id },
        permissions: ['users.read'],
      });
      await prisma.base.rolePermission.updateMany({
        where: { roleId: account.roles[1]!.id },
        data: { deletedAt: new Date() },
      });
      const switched = await http
        .post(`${path}/switch-role`)
        .set(bearer((selected.body as { data: Tokens }).data.accessToken))
        .send({ roleId: account.roles[1]!.id })
        .expect(200);
      expect((switched.body as { data: object }).data).toMatchObject({ permissions: [] });
  });

  it('requires explicit selection even when the admin has exactly one role', async () => {
    const user = await createTestUser(prisma, { roleSlug: 'user' });
    await prisma.base.user.update({
      where: { id: user.id },
      data: { password: await app.get(PasswordService).hash('Role-selection-test-42') },
    });
    const response = await request(app.getHttpServer() as Server)
      .post('/api/v1/admin/auth/login/password')
      .send({ nationalCode: user.nationalCode, password: 'Role-selection-test-42' })
      .expect(200);
    expect(response.body as unknown).toMatchObject({
      data: {
        requiresRoleSelection: true,
        selectionToken: expect.any(String) as unknown,
        roles: [{ id: user.roleId }],
      },
    });
    expect((response.body as { data: object }).data).not.toHaveProperty('accessToken');
    expect((response.body as { data: object }).data).not.toHaveProperty('refreshToken');
    expect(await prisma.base.session.count({ where: { userId: user.id } })).toBe(0);
  });

  it('consumes selection once, creates one session, and limits permissions to the selected role', async () => {
    const account = await multiRoleAccount(app, [['users.read'], ['roles.read']]);
    const http = request(app.getHttpServer() as Server);
    const login = await http
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    const selection = (login.body as { data: Selection }).data;
    await http.get('/api/v1/admin/users').set(bearer(selection.selectionToken)).expect(401);
    await http
      .post('/api/v1/admin/auth/refresh')
      .send({ refreshToken: selection.selectionToken })
      .expect(401);
    const selected = await http
      .post('/api/v1/admin/auth/select-role')
      .send({ selectionToken: selection.selectionToken, roleId: account.roles[0]!.id })
      .expect(200);
    const tokens = (selected.body as { data: Tokens }).data;
    await http.get('/api/v1/admin/users').set(bearer(tokens.accessToken)).expect(200);
    await http.get('/api/v1/admin/roles').set(bearer(tokens.accessToken)).expect(403);
    const me = await http.get('/api/v1/admin/auth/me').set(bearer(tokens.accessToken)).expect(200);
    expect((me.body as { data: object }).data).toMatchObject({
      activeRole: { id: account.roles[0]!.id },
      permissions: ['users.read'],
    });
    expect((me.body as { data: object }).data).not.toHaveProperty('role');
    await http
      .post('/api/v1/admin/auth/select-role')
      .send({ selectionToken: selection.selectionToken, roleId: account.roles[0]!.id })
      .expect(401);
    expect(await prisma.base.session.count({ where: { userId: account.user.id } })).toBe(1);
  });

  it('does not consume a valid challenge for an unassigned role and permits exactly one concurrent selection', async () => {
    const account = await multiRoleAccount(app);
    const other = await multiRoleAccount(app);
    const http = request(app.getHttpServer() as Server);
    const login = await http
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    const selection = (login.body as { data: Selection }).data;
    await http
      .post('/api/v1/admin/auth/select-role')
      .send({ selectionToken: selection.selectionToken, roleId: other.roles[0]!.id })
      .expect(403);
    const responses = await Promise.all([
      http
        .post('/api/v1/admin/auth/select-role')
        .send({ selectionToken: selection.selectionToken, roleId: account.roles[0]!.id }),
      http
        .post('/api/v1/admin/auth/select-role')
        .send({ selectionToken: selection.selectionToken, roleId: account.roles[1]!.id }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([200, 401]);
    expect(await prisma.base.session.count({ where: { userId: account.user.id } })).toBe(1);
  });

  it('switches only the current session and never resurrects an old token after A to B to A', async () => {
    const account = await multiRoleAccount(app);
    const http = request(app.getHttpServer() as Server);
    const login = await http
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    const first = await http
      .post('/api/v1/admin/auth/select-role')
      .send({
        selectionToken: (login.body as { data: Selection }).data.selectionToken,
        roleId: account.roles[0]!.id,
      })
      .expect(200);
    const tokens = (first.body as { data: Tokens }).data;
    const secondLogin = await http
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    const second = await http
      .post('/api/v1/admin/auth/select-role')
      .send({
        selectionToken: (secondLogin.body as { data: Selection }).data.selectionToken,
        roleId: account.roles[1]!.id,
      })
      .expect(200);
    const otherTokens = (second.body as { data: Tokens }).data;
    const otherSessionBefore = await prisma.base.session.findFirstOrThrow({
      where: { userId: account.user.id, activeRoleId: account.roles[1]!.id },
    });
    const switched = await http
      .post('/api/v1/admin/auth/switch-role')
      .set(bearer(tokens.accessToken))
      .send({ roleId: account.roles[1]!.id })
      .expect(200);
    const next = (switched.body as { data: Tokens }).data;
    await http.get('/api/v1/admin/auth/me').set(bearer(tokens.accessToken)).expect(401);
    const back = await http
      .post('/api/v1/admin/auth/switch-role')
      .set(bearer(next.accessToken))
      .send({ roleId: account.roles[0]!.id })
      .expect(200);
    await http.get('/api/v1/admin/auth/me').set(bearer(tokens.accessToken)).expect(401);
    await http
      .get('/api/v1/admin/auth/me')
      .set(bearer((back.body as { data: Tokens }).data.accessToken))
      .expect(200);
    await http.get('/api/v1/admin/auth/me').set(bearer(otherTokens.accessToken)).expect(200);
    expect(
      await prisma.base.session.findUniqueOrThrow({ where: { id: otherSessionBefore.id } }),
    ).toEqual(otherSessionBefore);
    expect(await prisma.base.session.count({ where: { userId: account.user.id } })).toBe(2);
  });

  it('consumes valid refresh proof before restricted recovery and detects replay after assignment loss', async () => {
    const account = await multiRoleAccount(app);
    const http = request(app.getHttpServer() as Server);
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
    await prisma.base.userRole.update({
      where: { userId_roleId: { userId: account.user.id, roleId: account.roles[0]!.id } },
      data: { deletedAt: new Date() },
    });
    await http.get('/api/v1/admin/auth/me').set(bearer(tokens.accessToken)).expect(401);
    const recovered = await http
      .post('/api/v1/admin/auth/refresh')
      .send({ refreshToken: tokens.refreshToken })
      .expect(200);
    expect((recovered.body as { data: object }).data).toMatchObject({
      requiresRoleSelection: true,
    });
    expect((recovered.body as { data: object }).data).not.toHaveProperty('accessToken');
    const completed = await http
      .post('/api/v1/admin/auth/select-role')
      .send({
        selectionToken: (recovered.body as { data: Selection }).data.selectionToken,
        roleId: account.roles[1]!.id,
      })
      .expect(200);
    const recoveredTokens = (completed.body as { data: Tokens }).data;
    await http.get('/api/v1/admin/auth/me').set(bearer(recoveredTokens.accessToken)).expect(200);
    expect(await prisma.base.session.count({ where: { userId: account.user.id } })).toBe(1);
    await http.post('/api/v1/admin/auth/refresh').send({ refreshToken: tokens.refreshToken }).expect(401);
    await http.get('/api/v1/admin/auth/me').set(bearer(recoveredTokens.accessToken)).expect(401);
    await http
      .post('/api/v1/admin/auth/select-role')
      .send({
        selectionToken: (recovered.body as { data: Selection }).data.selectionToken,
        roleId: account.roles[1]!.id,
      })
      .expect(401);
  });

  it('exposes no admin selection or switch operation on website auth', async () => {
    const http = request(app.getHttpServer() as Server);
    await http.post('/api/v1/website/auth/select-role').send({}).expect(404);
    await http.post('/api/v1/website/auth/switch-role').send({}).expect(404);
    await http.get('/api/v1/website/auth/available-roles').expect(404);
  });

  it('checks account state again before consuming an already issued challenge', async () => {
    const account = await multiRoleAccount(app);
    const http = request(app.getHttpServer() as Server);
    const login = await http
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    await prisma.base.user.update({ where: { id: account.user.id }, data: { status: 'INACTIVE' } });
    await http
      .post('/api/v1/admin/auth/select-role')
      .send({
        selectionToken: (login.body as { data: Selection }).data.selectionToken,
        roleId: account.roles[0]!.id,
      })
      .expect(401);
    expect(await prisma.base.session.count({ where: { userId: account.user.id } })).toBe(0);
  });

  it('rejects expired role-selection proof without creating a session', async () => {
    const account = await multiRoleAccount(app);
    const http = request(app.getHttpServer() as Server);
    const login = await http
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    await prisma.base.authChallenge.updateMany({
      where: { userId: account.user.id, purpose: 'ROLE_SELECTION' },
      data: { expiresAt: new Date(0) },
    });
    await http
      .post('/api/v1/admin/auth/select-role')
      .send({
        selectionToken: (login.body as { data: Selection }).data.selectionToken,
        roleId: account.roles[0]!.id,
      })
      .expect(401);
    expect(await prisma.base.session.count({ where: { userId: account.user.id } })).toBe(0);
  });

  it('rechecks a removed role and leaves the proof available for another assigned role', async () => {
    const account = await multiRoleAccount(app);
    const http = request(app.getHttpServer() as Server);
    const login = await http
      .post('/api/v1/admin/auth/login/password')
      .send(account.credentials)
      .expect(200);
    const selectionToken = (login.body as { data: Selection }).data.selectionToken;
    await prisma.base.userRole.update({
      where: { userId_roleId: { userId: account.user.id, roleId: account.roles[0]!.id } },
      data: { deletedAt: new Date() },
    });
    await http
      .post('/api/v1/admin/auth/select-role')
      .send({ selectionToken, roleId: account.roles[0]!.id })
      .expect(403);
    await http
      .post('/api/v1/admin/auth/select-role')
      .send({ selectionToken, roleId: account.roles[1]!.id })
      .expect(200);
  });
});
