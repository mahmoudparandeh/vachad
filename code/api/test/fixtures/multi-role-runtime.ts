import assert from 'node:assert/strict';
import type { PrismaService } from '@/prisma/prisma.service';
import type { PasswordService } from '@modules/auth/password.service';
import type { RuntimeHttp } from './runtime-http';
import { createCustomRole, createTestUser } from './auth.helper';
import { selectRuntimeRole } from './role-auth-runtime';
import { RUNTIME_PASSWORD } from './runtime.factory';

interface Tokens {
  accessToken: string;
  refreshToken: string;
}
export async function verifyMultiRoleAuth(
  http: RuntimeHttp,
  prisma: PrismaService,
  passwords: PasswordService,
) {
  const roleA = await createCustomRole(prisma, ['users.read']);
  const roleB = await createCustomRole(prisma, ['roles.read']);
  const user = await createTestUser(prisma, { roleSlug: roleA.slug });
  await prisma.base.userRole.create({ data: { userId: user.id, roleId: roleB.id } });
  await prisma.base.user.update({
    where: { id: user.id },
    data: { password: await passwords.hash(RUNTIME_PASSWORD) },
  });
  const credentials = { nationalCode: user.nationalCode, password: RUNTIME_PASSWORD };
  for (const prefix of ['admin/auth']) {
    const path = `/api/v1/${prefix}`;
    const primary = await http.json<{ selectionToken: string }>(
      'POST',
      `${path}/login/password`,
      200,
      'multiple roles require selection before any session',
      { body: credentials },
    );
    await http.check('GET', `${path}/me`, 401, 'opaque selection proof is not access JWT', {
      token: primary.selectionToken,
    });
    await http.check('POST', `${path}/refresh`, 401, 'opaque selection proof is not refresh JWT', {
      body: { refreshToken: primary.selectionToken },
    });
    const tokens = await selectRuntimeRole(http, primary, path, roleA.id);
    await http.check('POST', `${path}/select-role`, 401, 'consumed role proof cannot be replayed', {
      body: { selectionToken: primary.selectionToken, roleId: roleA.id },
    });
    const available = await http.json<Array<{ id: string }>>(
      'GET',
      `${path}/available-roles`,
      200,
      'self-only usable assigned role summaries',
      { token: tokens.accessToken },
    );
    assert.deepEqual(available.map((role) => role.id).sort(), [roleA.id, roleB.id].sort());
    await http.check('GET', '/api/v1/admin/users', 200, 'role A permission granted', {
      token: tokens.accessToken,
    });
    await http.check('GET', '/api/v1/admin/roles', 403, 'unselected role B permission excluded', {
      token: tokens.accessToken,
    });
    const switched = await http.json<Tokens>(
      'POST',
      `${path}/switch-role`,
      200,
      'switch only current role context',
      { token: tokens.accessToken, body: { roleId: roleB.id } },
    );
    await http.check('GET', `${path}/me`, 401, 'pre-switch access invalid immediately', {
      token: tokens.accessToken,
    });
    await http.check('GET', '/api/v1/admin/users', 403, 'previous-role permission removed', {
      token: switched.accessToken,
    });
    await http.check('GET', '/api/v1/admin/roles', 200, 'selected role B permission granted', {
      token: switched.accessToken,
    });
    const back = await http.json<Tokens>(
      'POST',
      `${path}/switch-role`,
      200,
      'switch back increments context generation',
      { token: switched.accessToken, body: { roleId: roleA.id } },
    );
    await http.check('GET', `${path}/me`, 401, 'A to B to A cannot resurrect old access', {
      token: tokens.accessToken,
    });
    const refreshed = await http.json<Tokens>(
      'POST',
      `${path}/refresh`,
      200,
      'refresh retains selected role from database',
      { body: { refreshToken: back.refreshToken } },
    );
    await http.check('POST', `${path}/refresh`, 400, 'refresh rejects arbitrary role parameter', {
      body: { refreshToken: refreshed.refreshToken, roleId: roleB.id },
    });
    await http.check('POST', `${path}/logout`, 200, 'logout current switched session', {
      token: refreshed.accessToken,
    });
    await http.check('POST', `${path}/refresh`, 401, 'logout invalidates current refresh', {
      body: { refreshToken: refreshed.refreshToken },
    });
  }
}
