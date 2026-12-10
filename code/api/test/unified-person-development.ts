/** Explicit, additive permission seed and read-only development verification. No migrations. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Client } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { seedPersonnelPermissions } from '../src/scripts/personnel-permissions.seed';
import { generateNationalCode } from './fixtures/auth.helper';

const PATH = 'storage/unified-person-development-verification.json';
const TABLES = [
  'persons',
  'users',
  'website_users',
  'personnel_profiles',
  'personnel_companions',
  'person_relationships',
  'companies',
  'company_representatives',
  'cities',
  'units',
  'positions',
  'fields',
  'roles',
  'permissions',
  'role_permissions',
  'files',
  'sessions',
  'refresh_tokens',
  'otp_verifications',
  'auth_challenges',
  '_prisma_migrations',
] as const;
type Fingerprint = { count: number; digest: string };
interface Snapshot {
  tables: Record<string, Fingerprint>;
  rbac: Fingerprint;
  files: string;
}
interface Evidence {
  recordedAt: string;
  cutoff: string;
  before: Snapshot;
  seeded?: Snapshot;
  final?: Snapshot;
  smoke?: {
    requests: number;
    operations: number;
    url: string;
    sessionRevoked: boolean;
    verifiedAt: string;
  };
}
function fileDigest() {
  const hash = createHash('sha256');
  function walk(path: string) {
    if (!existsSync(path)) return;
    for (const entry of readdirSync(path, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const target = resolve(path, entry.name);
      assert.ok(!entry.isSymbolicLink(), 'Unexpected storage symlink');
      if (entry.isDirectory()) walk(target);
      else {
        hash.update(target);
        hash.update(readFileSync(target));
      }
    }
  }
  walk('storage/public');
  walk('storage/private');
  return hash.digest('hex');
}
async function snapshot(client: Client, ownSession?: string): Promise<Snapshot> {
  const tables: Record<string, Fingerprint> = {};
  for (const table of TABLES) {
    const exclude =
      ownSession && table === 'sessions'
        ? 'WHERE id<>$1::uuid'
        : ownSession && table === 'refresh_tokens'
          ? 'WHERE session_id IS DISTINCT FROM $1::uuid'
          : '';
    tables[table] = (
      await client.query<Fingerprint>(
        `SELECT count(*)::int AS count,md5(coalesce(string_agg(to_jsonb(t)::text,E'\n' ORDER BY id),'')) AS digest FROM "${table}" t ${exclude}`,
        exclude ? [ownSession] : [],
      )
    ).rows[0]!;
  }
  const rbac = (
    await client.query<Fingerprint>(
      "SELECT count(*)::int AS count,md5(coalesce(string_agg(payload,E'\n' ORDER BY payload),'')) AS digest FROM (SELECT to_jsonb(p)::text payload FROM permissions p WHERE slug NOT LIKE 'persons.%' UNION ALL SELECT to_jsonb(rp)::text FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id WHERE p.slug NOT LIKE 'persons.%') x",
    )
  ).rows[0]!;
  return { tables, rbac, files: fileDigest() };
}
function preserved(before: Snapshot, after: Snapshot, seed = false) {
  for (const table of TABLES)
    if (!(seed && ['permissions', 'role_permissions'].includes(table)))
      assert.deepEqual(after.tables[table], before.tables[table], `Changed existing ${table}`);
  assert.deepEqual(after.rbac, before.rbac, 'Existing RBAC changed');
  assert.equal(after.files, before.files, 'Existing file bytes changed');
}
async function main() {
  const phase = process.argv[2];
  assert.ok(
    ['snapshot', 'seed', 'smoke'].includes(phase ?? ''),
    'Expected snapshot, seed or smoke',
  );
  const parsed = config({ path: '.env', processEnv: {}, quiet: true }).parsed;
  assert.ok(parsed?.DATABASE_URL, 'Explicit development environment required');
  assert.equal(parsed.AUTH_LEGACY_CUTOFF, '2026-12-05T19:02:08.167Z');
  const url = new URL(parsed.DATABASE_URL);
  assert.ok(
    ['localhost', '127.0.0.1'].includes(url.hostname) &&
      url.port === '55432' &&
      url.pathname === '/vachad',
    'Development database mismatch',
  );
  const client = new Client({ connectionString: parsed.DATABASE_URL });
  await client.connect();
  try {
    assert.equal(
      (await client.query<{ database: string }>('SELECT current_database() AS database')).rows[0]
        ?.database,
      'vachad',
    );
    if (phase === 'snapshot') {
      assert.ok(!existsSync(PATH), 'Do not overwrite the preservation baseline');
      const before = await snapshot(client);
      mkdirSync('storage', { recursive: true });
      writeFileSync(
        PATH,
        JSON.stringify(
          {
            recordedAt: new Date().toISOString(),
            cutoff: parsed.AUTH_LEGACY_CUTOFF,
            before,
          } satisfies Evidence,
          null,
          2,
        ),
      );
      process.stdout.write(
        JSON.stringify({
          phase,
          tables: TABLES.length,
          migrations: before.tables._prisma_migrations?.count,
          preservation: 'baseline captured',
          cutoffVerified: true,
        }) + '\n',
      );
      return;
    }
    const evidence = JSON.parse(readFileSync(PATH, 'utf8')) as Evidence;
    assert.equal(evidence.cutoff, parsed.AUTH_LEGACY_CUTOFF);
    if (phase === 'seed') {
      preserved(evidence.before, await snapshot(client));
      const prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: parsed.DATABASE_URL }),
      });
      try {
        await prisma.$transaction((tx) => seedPersonnelPermissions(tx, 'persons.'));
        const once = await snapshot(client);
        await prisma.$transaction((tx) => seedPersonnelPermissions(tx, 'persons.'));
        evidence.seeded = await snapshot(client);
        preserved(once, evidence.seeded);
      } finally {
        await prisma.$disconnect();
      }
      preserved(evidence.before, evidence.seeded, true);
      const grants = await client.query<{ slug: string; role: string }>(
        "SELECT p.slug,r.slug AS role FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id JOIN roles r ON r.id=rp.role_id WHERE p.slug LIKE 'persons.%' AND p.deleted_at IS NULL AND rp.deleted_at IS NULL ORDER BY p.slug",
      );
      assert.deepEqual(
        grants.rows.map((r) => r.slug),
        ['persons.create', 'persons.read', 'persons.update'],
      );
      assert.ok(grants.rows.every((r) => r.role === 'super-admin'));
      process.stdout.write(
        JSON.stringify({
          phase,
          permissions: 3,
          grants: 3,
          role: 'super-admin',
          idempotence: 'PASS',
          preservation: 'PASS',
        }) + '\n',
      );
    } else {
      assert.ok(evidence.seeded, 'Seed verification must finish first');
      preserved(evidence.seeded, await snapshot(client));
      const base = 'http://127.0.0.1:5555';
      let requests = 0;
      let token: string | undefined;
      const call = async (
        method: string,
        path: string,
        expected: number,
        body?: unknown,
        auth = true,
      ) => {
        const response = await fetch(base + path, {
          method,
          headers: {
            'content-type': 'application/json',
            'user-agent': 'unified-person-development-verification',
            ...(auth && token ? { authorization: `Bearer ${token}` } : {}),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          signal: AbortSignal.timeout(15000),
        });
        requests++;
        assert.equal(response.status, expected, `${method} ${path}`);
        return (await response.json()) as {
          data: unknown;
          paths?: Record<string, Record<string, { operationId: string }>>;
        };
      };
      const spec = await call('GET', '/swagger-json', 200, undefined, false);
      assert.deepEqual(spec, JSON.parse(readFileSync('openapi.json', 'utf8')));
      const operations = Object.values(spec.paths!).flatMap((p) =>
        ['get', 'post', 'patch', 'put', 'delete'].flatMap((m) => (p[m] ? [p[m]] : [])),
      );
      assert.equal(operations.length, 98);
      assert.equal(new Set(operations.map((o) => o.operationId)).size, 98);
      await call('GET', '/api/v1/health', 200, undefined, false);
      await call(
        'POST',
        '/api/v1/admin/persons/lookup',
        401,
        { nationalCode: parsed.ADMIN_NATIONAL_CODE },
        false,
      );
      const sessionIds: string[] = [];
      try {
        const login = await call(
          'POST',
          '/api/v1/admin/auth/login/password',
          200,
          { nationalCode: parsed.ADMIN_NATIONAL_CODE, password: parsed.ADMIN_PASSWORD },
          false,
        );
        const tokens = login.data as { accessToken: string; refreshToken: string };
        token = tokens.accessToken;
        sessionIds.push(
          (JSON.parse(Buffer.from(token.split('.')[1]!, 'base64url').toString()) as { sid: string })
            .sid,
        );
        await call('GET', '/api/v1/admin/auth/me', 200);
        await call('GET', '/api/v1/website/auth/me', 401);
        const beforeLookup = await snapshot(client, sessionIds[0]);
        const found = (
          await call('POST', '/api/v1/admin/persons/lookup', 200, {
            nationalCode: parsed.ADMIN_NATIONAL_CODE,
          })
        ).data as { exists: boolean; person: { id: string } };
        assert.equal(found.exists, true);
        assert.deepEqual(
          Object.keys(found.person).sort(),
          [
            'id',
            'firstName',
            'lastName',
            'nationalCode',
            'fatherName',
            'phone',
            'gender',
            'birthDate',
          ].sort(),
        );
        let missing = generateNationalCode();
        while (
          (await client.query('SELECT id FROM persons WHERE national_code=$1', [missing])).rows
            .length
        )
          missing = generateNationalCode();
        assert.deepEqual(
          (await call('POST', '/api/v1/admin/persons/lookup', 200, { nationalCode: missing })).data,
          { exists: false, person: null },
        );
        await call('POST', '/api/v1/admin/persons/lookup', 400, { nationalCode: '1234567890' });
        preserved(beforeLookup, await snapshot(client, sessionIds[0]));
        for (const resource of [
          'users',
          'personnel',
          'personnel-companions',
          'companies',
          'cities',
          'units',
          'positions',
          'fields',
          'permissions',
        ])
          await call('GET', `/api/v1/admin/${resource}`, 200);
        await call('GET', '/api/v1/admin/personnel/all', 200);
        await call('GET', '/api/v1/admin/personnel-companions/all', 400);
        for (const [table, resource] of [
          ['users', 'users'],
          ['personnel_profiles', 'personnel'],
          ['personnel_companions', 'personnel-companions'],
        ] as const) {
          const sample = (
            await client.query<{ id: string; parent_id?: string }>(
              `SELECT * FROM "${table}" WHERE deleted_at IS NULL LIMIT 1`,
            )
          ).rows[0];
          if (sample) {
            await call('GET', `/api/v1/admin/${resource}/${sample.id}`, 200);
            if (table === 'personnel_companions')
              await call(
                'GET',
                `/api/v1/admin/personnel-companions/all?parentId=${sample.parent_id!}`,
                200,
              );
          }
        }
        token = (
          (
            await call('POST', '/api/v1/admin/auth/refresh', 200, {
              refreshToken: tokens.refreshToken,
            })
          ).data as { accessToken: string }
        ).accessToken;
      } finally {
        for (const ownSession of sessionIds) {
          await client.query('BEGIN');
          await client.query(
            'UPDATE sessions SET revoked_at=COALESCE(revoked_at,now()),updated_at=now() WHERE id=$1',
            [ownSession],
          );
          await client.query(
            'UPDATE refresh_tokens SET revoked_at=COALESCE(revoked_at,now()),updated_at=now() WHERE session_id=$1',
            [ownSession],
          );
          await client.query('COMMIT');
        }
      }
      await call('GET', '/api/v1/admin/auth/me', 401);
      evidence.final = await snapshot(client, sessionIds[0]);
      preserved(evidence.seeded, evidence.final);
      evidence.smoke = {
        requests,
        operations: operations.length,
        url: base,
        sessionRevoked: true,
        verifiedAt: new Date().toISOString(),
      };
      process.stdout.write(
        JSON.stringify({ phase, ...evidence.smoke, preservation: 'PASS' }) + '\n',
      );
    }
    writeFileSync(PATH, JSON.stringify(evidence, null, 2));
  } finally {
    await client.end();
  }
}
void main().catch((error: unknown) => {
  process.stderr.write(
    `Unified Person development verification failed: ${error instanceof assert.AssertionError ? error.message.split('\n')[0] : error instanceof Error ? error.name : 'unknown error'}\n`,
  );
  process.exitCode = 1;
});
