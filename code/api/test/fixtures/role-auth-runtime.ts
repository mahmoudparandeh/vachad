import assert from 'node:assert/strict';
import type { RuntimeHttp } from './runtime-http';

export async function selectRuntimeRole(
  http: RuntimeHttp,
  primary: unknown,
  path = '/api/v1/admin/auth',
  roleId?: string,
) {
  const selection = primary as {
    requiresRoleSelection: boolean;
    selectionToken: string;
    roles: Array<{ id: string }>;
  };
  assert.equal(selection.requiresRoleSelection, true);
  assert.equal('accessToken' in selection, false);
  assert.equal('refreshToken' in selection, false);
  assert.ok(selection.roles[0]);
  return http.json<{ accessToken: string; refreshToken: string }>(
    'POST',
    `${path}/select-role`,
    200,
    'explicit mandatory role selection',
    { body: { selectionToken: selection.selectionToken, roleId: roleId ?? selection.roles[0].id } },
  );
}
