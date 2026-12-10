import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';

import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { ERROR_CODES } from '@common/constants/error-codes';
import {
  ADMIN_ROLE_SLUG,
  PERMISSIONS,
  SUPER_ADMIN_ROLE_SLUG,
  USER_ROLE_SLUG,
} from '@common/constants/rbac.constants';
import { PrismaService } from '@/prisma/prisma.service';
import { createTestApp } from './create-test-app';
import { bearer, createTestUser, ensureRbac, signAccessToken } from './fixtures/auth.helper';

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

interface RoleResponse {
  id: string;
  name: string;
  slug: string;
  isSystem: boolean;
  permissions?: Array<{ id: string; slug: string }>;
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

interface Page<T> {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

describeWithDatabase('RBAC module (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;
  let usersReadPermissionId: string;
  let customRole: RoleResponse;
  let customRoleSlug: string;
  let memberTokenForLater = '';

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    await ensureRbac(prisma);

    const admin = await createTestUser(prisma, { roleSlug: SUPER_ADMIN_ROLE_SLUG });
    adminToken = await signAccessToken(app, admin.id);

    const regular = await createTestUser(prisma, { roleSlug: USER_ROLE_SLUG });
    userToken = await signAccessToken(app, regular.id);

    const permission = await prisma.base.permission.findUniqueOrThrow({
      where: { slug: PERMISSIONS.USERS_READ },
      select: { id: true },
    });
    usersReadPermissionId = permission.id;
  });

  afterAll(async () => {
    await app.close();
  });

  function server(): Server {
    return app.getHttpServer() as Server;
  }

  it('lists permissions for an administrator', async () => {
    const response = await request(server())
      .get('/api/v1/admin/permissions?search=users.read')
      .set(bearer(adminToken))
      .expect(200);

    const body = response.body as Envelope<Array<{ slug: string }>>;
    expect(body.data.some((item) => item.slug === PERMISSIONS.USERS_READ)).toBe(true);
  });

  it('denies permission listing to a regular user', async () => {
    await request(server()).get('/api/v1/admin/permissions').set(bearer(userToken)).expect(403);
  });

  it('creates a custom role', async () => {
    customRoleSlug = `e2e-role-${Date.now()}`;
    const response = await request(server())
      .post('/api/v1/admin/roles')
      .set(bearer(adminToken))
      .send({ name: `نقش ${customRoleSlug}`, slug: customRoleSlug, description: 'نقش آزمایشی' })
      .expect(201);

    customRole = (response.body as Envelope<RoleResponse>).data;
    expect(customRole.slug).toBe(customRoleSlug);
    expect(customRole.isSystem).toBe(false);
  });

  it('finds the role in the paginated list', async () => {
    const response = await request(server())
      .get('/api/v1/admin/roles')
      .query({ search: customRoleSlug })
      .set(bearer(adminToken))
      .expect(200);

    const body = response.body as Envelope<Page<RoleResponse>>;
    expect(body.data.items.some((item) => item.id === customRole.id)).toBe(true);
  });

  it('updates a custom role', async () => {
    const response = await request(server())
      .patch(`/api/v1/admin/roles/${customRole.id}`)
      .set(bearer(adminToken))
      .send({ name: `نقش ویرایش‌شده ${customRoleSlug}` })
      .expect(200);

    expect((response.body as Envelope<RoleResponse>).data.name).toContain('ویرایش‌شده');
  });

  it('assigns a permission and grants access on the next request', async () => {
    const assigned = await request(server())
      .post(`/api/v1/admin/roles/${customRole.id}/permissions`)
      .set(bearer(adminToken))
      .send({ permissionIds: [usersReadPermissionId] })
      .expect(200);

    expect((assigned.body as Envelope<RoleResponse>).data.permissions).toHaveLength(1);

    const member = await createTestUser(prisma, { roleSlug: customRoleSlug });
    const memberToken = await signAccessToken(app, member.id);

    await request(server()).get('/api/v1/admin/users').set(bearer(memberToken)).expect(200);

    memberTokenForLater = memberToken;
  });

  it('revokes access immediately when the permission is removed', async () => {
    await request(server())
      .delete(`/api/v1/admin/roles/${customRole.id}/permissions/${usersReadPermissionId}`)
      .set(bearer(adminToken))
      .expect(200);

    await request(server()).get('/api/v1/admin/users').set(bearer(memberTokenForLater)).expect(403);
  });

  it('rejects assigning a permission id that does not exist', async () => {
    const response = await request(server())
      .post(`/api/v1/admin/roles/${customRole.id}/permissions`)
      .set(bearer(adminToken))
      .send({ permissionIds: [randomUUID()] })
      .expect(404);

    expect((response.body as { code: string }).code).toBe(ERROR_CODES.NOT_FOUND);
  });

  it('protects system roles from slug changes and deletion', async () => {
    const role = await prisma.base.role.findUniqueOrThrow({
      where: { slug: ADMIN_ROLE_SLUG },
      select: { id: true },
    });

    await request(server())
      .patch(`/api/v1/admin/roles/${role.id}`)
      .set(bearer(adminToken))
      .send({ slug: 'renamed-admin' })
      .expect(400);

    await request(server()).delete(`/api/v1/admin/roles/${role.id}`).set(bearer(adminToken)).expect(400);
  });

  it('refuses to delete a role that still has users', async () => {
    const role = await prisma.base.role.create({
      data: { name: `نقش دارای کاربر ${Date.now()}`, slug: `e2e-in-use-${Date.now()}` },
      select: { id: true, slug: true },
    });
    await createTestUser(prisma, { roleSlug: role.slug });

    const response = await request(server())
      .delete(`/api/v1/admin/roles/${role.id}`)
      .set(bearer(adminToken))
      .expect(409);

    expect((response.body as { code: string }).code).toBe(ERROR_CODES.CONFLICT);
  });
});
