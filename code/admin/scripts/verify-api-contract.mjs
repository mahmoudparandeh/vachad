import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { deepStrictEqual, strictEqual } from 'node:assert';

const base = process.env.ADMIN_CONTRACT_API_URL ?? 'http://127.0.0.1:5555';
const spec = JSON.parse(await readFile(fileURLToPath(new URL('../../api/openapi.json', import.meta.url)), 'utf8'));
const live = await fetch(`${base}/swagger-json`).then((response) => response.json());
deepStrictEqual(live.paths, spec.paths, 'Live paths differ from the generated contract source.');
deepStrictEqual(live.components.schemas, spec.components.schemas, 'Live schemas differ from the generated contract source.');
const health = await fetch(`${base}/api/v1/health`);
strictEqual(health.status, 200);
strictEqual((await health.json()).success, true);
const resources = ['auth/me', 'auth/available-roles', 'users', 'roles', 'permissions', 'companies', 'personnel', 'personnel-companions', 'cities', 'units', 'positions', 'fields'];
for (const resource of resources) {
  const response = await fetch(`${base}/api/v1/${resource}`);
  strictEqual(response.status, 401, `Expected an unauthenticated boundary for ${resource}.`);
  const body = await response.json();
  strictEqual(body.success, false);
  strictEqual(typeof body.code, 'string');
}
console.info(`Live contract verified: paths and schemas match; health 200; ${resources.length} protected GET boundaries return 401. No business mutation or SMS request was sent.`);
