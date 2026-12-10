/** Explicit development deployment/smoke command. Never imported by the app or test suites. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Client } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import {
  deployPersonnel,
  PERSONNEL_MIGRATION,
  COMPANION_MIGRATION,
} from '../src/scripts/personnel-deployment';
import { seedPersonnelPermissions } from '../src/scripts/personnel-permissions.seed';

const COMPANIONS = process.argv.includes('--companions');
const MIGRATION = COMPANIONS ? COMPANION_MIGRATION : PERSONNEL_MIGRATION;
const PREFIX = COMPANIONS ? 'personnel-companions.' : 'personnel.';
const TABLES = [
  'persons',
  'users',
  'website_users',
  'personnel_profiles',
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
  ...(COMPANIONS ? (['personnel_companions'] as const) : []),
] as const;
const PATH = COMPANIONS
  ? 'storage/companions-development-verification.json'
  : 'storage/personnel-development-verification.json';
type Fingerprint = { count: number; digest: string };
interface Snapshot {
  tables: Record<string, Fingerprint>;
  personnelLegacy: Fingerprint;
  preservedRbac: Fingerprint;
  files: string;
}
interface Evidence {
  recordedAt: string;
  cutoff: string;
  before: Snapshot;
  afterMigration?: Snapshot;
  afterSeed?: Snapshot;
  final?: Snapshot;
  migration?: unknown;
  smoke?: {
    requests: number;
    operations: number;
    verifiedAt: string;
    url: string;
    sessionRevoked: boolean;
  };
}

function fileFingerprint() {
  const hash = createHash('sha256');
  function walk(path: string) {
    if (!existsSync(path)) return;
    for (const entry of readdirSync(path, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const target = resolve(path, entry.name);
      if (entry.isSymbolicLink())
        throw new Error('Unexpected storage symlink; preservation stopped');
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
    if (
      table === 'personnel_companions' &&
      !(
        await client.query<{ present: boolean }>(
          "SELECT to_regclass('public.personnel_companions') IS NOT NULL AS present",
        )
      ).rows[0]?.present
    ) {
      tables[table] = { count: 0, digest: 'd41d8cd98f00b204e9800998ecf8427e' };
      continue;
    }
    const exclude =
      ownSession && table === 'sessions'
        ? 'WHERE id<>$1::uuid'
        : ownSession && table === 'refresh_tokens'
          ? 'WHERE session_id IS DISTINCT FROM $1::uuid'
          : '';
    const result = await client.query<Fingerprint>(
      `SELECT count(*)::int AS count,md5(coalesce(string_agg(to_jsonb(t)::text,E'\n' ORDER BY id),'')) AS digest FROM "${table}" t ${exclude}`,
      exclude ? [ownSession] : [],
    );
    tables[table] = result.rows[0]!;
  }
  const legacy = await client.query<Fingerprint>(
    "SELECT count(*)::int AS count,md5(coalesce(string_agg((to_jsonb(t)-ARRAY['city_id','unit_id','position_id','field_id','status','organizational_status'])::text,E'\n' ORDER BY id),'')) AS digest FROM personnel_profiles t",
  );
  const rbac = await client.query<Fingerprint>(
    "SELECT count(*)::int AS count,md5(coalesce(string_agg(payload,E'\n' ORDER BY payload),'')) AS digest FROM (SELECT to_jsonb(p)::text payload FROM permissions p WHERE slug NOT LIKE $1 UNION ALL SELECT to_jsonb(rp)::text FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id WHERE p.slug NOT LIKE $1) x",
    [PREFIX + '%'],
  );
  return {
    tables,
    personnelLegacy: legacy.rows[0]!,
    preservedRbac: rbac.rows[0]!,
    files: fileFingerprint(),
  };
}
function preserved(
  before: Snapshot,
  after: Snapshot,
  options: { migration?: boolean; seed?: boolean } = {},
) {
  for (const table of TABLES) {
    if (options.migration && table === 'personnel_profiles')
      assert.deepEqual(
        after.personnelLegacy,
        before.personnelLegacy,
        'old personnel values/timestamps changed',
      );
    else if (!(options.seed && ['permissions', 'role_permissions'].includes(table)))
      assert.deepEqual(after.tables[table], before.tables[table], `preservation failed: ${table}`);
  }
  assert.deepEqual(after.preservedRbac, before.preservedRbac, 'existing RBAC changed');
  assert.equal(after.files, before.files, 'development file bytes changed');
}

async function main() {
  const phase = process.argv[2];
  assert.ok(
    ['snapshot', 'deploy', 'seed', 'smoke'].includes(phase ?? ''),
    'Expected explicit snapshot/deploy/seed/smoke phase',
  );
  const parsed = config({ path: '.env', processEnv: {}, quiet: true }).parsed;
  assert.ok(parsed?.DATABASE_URL, 'Explicit development configuration required');
  assert.equal(
    parsed.AUTH_LEGACY_CUTOFF,
    '2026-12-05T19:02:08.167Z',
    'The fixed auth cutoff must not change',
  );
  const url = new URL(parsed.DATABASE_URL);
  assert.ok(
    ['localhost', '127.0.0.1'].includes(url.hostname) &&
      url.port === '55432' &&
      url.pathname === '/vachad',
    'Development endpoint mismatch',
  );
  const client = new Client({ connectionString: parsed.DATABASE_URL });
  await client.connect();
  let evidence: Evidence;
  try {
    const identity = await client.query<{ database: string; schema: string; version: string }>(
      'SELECT current_database() AS database,current_schema() AS schema,version() AS version',
    );
    assert.equal(identity.rows[0]?.database, 'vachad');
    assert.equal(identity.rows[0]?.schema, 'public');
    assert.match(identity.rows[0].version, /PostgreSQL 18\.1/);
    if (phase === 'snapshot') {
      assert.ok(
        !existsSync(PATH),
        'Preservation evidence already exists; do not overwrite the baseline',
      );
      evidence = {
        recordedAt: new Date().toISOString(),
        cutoff: parsed.AUTH_LEGACY_CUTOFF,
        before: await snapshot(client),
      };
      mkdirSync('storage', { recursive: true });
      writeFileSync(PATH, JSON.stringify(evidence, null, 2));
      process.stdout.write(
        `${JSON.stringify({ phase, counts: Object.fromEntries(TABLES.map((t) => [t, evidence.before.tables[t]!.count])), cutoff: evidence.cutoff })}\n`,
      );
      return;
    }
    evidence = JSON.parse(readFileSync(PATH, 'utf8')) as Evidence;
    assert.equal(evidence.cutoff, parsed.AUTH_LEGACY_CUTOFF);
    if (phase === 'deploy') {
      preserved(evidence.before, await snapshot(client));
      evidence.migration = await deployPersonnel(parsed.DATABASE_URL, MIGRATION);
      evidence.afterMigration = await snapshot(client);
      preserved(evidence.before, evidence.afterMigration, { migration: true });
      const journal = await client.query<{ migration_name: string }>(
        'SELECT migration_name FROM _prisma_migrations WHERE migration_name=$1 AND finished_at IS NOT NULL AND rolled_back_at IS NULL',
        [MIGRATION],
      );
      assert.equal(journal.rows.length, 1);
      process.stdout.write(
        `${JSON.stringify({ phase, migration: MIGRATION, result: evidence.migration, preservation: 'PASS' })}\n`,
      );
    } else if (phase === 'seed') {
      assert.ok(evidence.afterMigration, 'Migration verification must finish first');
      preserved(evidence.afterMigration, await snapshot(client));
      const prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: parsed.DATABASE_URL }),
      });
      try {
        await prisma.$transaction((tx) => seedPersonnelPermissions(tx, PREFIX));
        const seeded = await snapshot(client);
        await prisma.$transaction((tx) => seedPersonnelPermissions(tx, PREFIX));
        evidence.afterSeed = await snapshot(client);
        preserved(seeded, evidence.afterSeed);
      } finally {
        await prisma.$disconnect();
      }
      preserved(evidence.afterMigration, evidence.afterSeed, { seed: true });
      const grants = await client.query<{ slug: string; role: string }>(
        'SELECT p.slug,r.slug AS role FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id JOIN roles r ON r.id=rp.role_id WHERE p.slug LIKE $1 AND p.deleted_at IS NULL AND rp.deleted_at IS NULL ORDER BY p.slug',
        [PREFIX + '%'],
      );
      assert.equal(grants.rows.length, 4);
      assert.ok(grants.rows.every((r) => r.role === 'super-admin'));
      process.stdout.write(
        `${JSON.stringify({ phase, permissions: 4, grantRole: 'super-admin', idempotence: 'PASS', existingRows: 'unchanged', accountsAndReferenceData: 'unchanged' })}\n`,
      );
    } else {
      assert.ok(evidence.afterSeed, 'Seed verification must finish first');
      preserved(evidence.afterSeed, await snapshot(client));
      const base = 'http://127.0.0.1:5555';
      let requests = 0;
      let token: string | undefined;
      const call = async (
        method: string,
        path: string,
        expected: number,
        body?: unknown,
        auth = true,
      ): Promise<Record<string, unknown>> => {
        const response = await fetch(`${base}${path}`, {
          method,
          headers: {
            'content-type': 'application/json',
            'user-agent': 'personnel-development-verification',
            ...(auth && token ? { authorization: `Bearer ${token}` } : {}),
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
          signal: AbortSignal.timeout(15000),
        });
        requests++;
        assert.equal(response.status, expected, `${method} ${path} returned ${response.status}`);
        return JSON.parse(await response.text()) as Record<string, unknown>;
      };
      const spec = await call('GET', '/swagger-json', 200, undefined, false);
      const committed = JSON.parse(readFileSync('openapi.json', 'utf8')) as unknown;
      assert.deepEqual(
        spec,
        committed,
        'Development Swagger differs from committed freshly built contract',
      );
      const operations = Object.values(
        spec.paths as Record<string, Record<string, { operationId: string }>>,
      ).flatMap((path) =>
        ['get', 'post', 'patch', 'put', 'delete'].flatMap((method) =>
          path[method] ? [path[method]] : [],
        ),
      );
      assert.equal(operations.length, 98);
      assert.equal(new Set(operations.map((op) => op.operationId)).size, 98);
      await call('GET', '/api/v1/health', 200, undefined, false);
      await call('GET', '/api/v1/admin/personnel', 401, undefined, false);
      const login = await call(
        'POST',
        '/api/v1/admin/auth/login/password',
        200,
        { nationalCode: parsed.ADMIN_NATIONAL_CODE, password: parsed.ADMIN_PASSWORD },
        false,
      );
      const tokens = login.data as { accessToken: string; refreshToken: string };
      token = tokens.accessToken;
      const ownSession = (
        JSON.parse(Buffer.from(token.split('.')[1]!, 'base64url').toString()) as { sid: string }
      ).sid;
      try {
        const me = await call('GET', '/api/v1/admin/auth/me', 200);
        assert.ok((me.data as { permissions: string[] }).permissions.includes('personnel.read'));
        const list = await call('GET', '/api/v1/admin/personnel', 200);
        const all = await call('GET', '/api/v1/admin/personnel/all', 200);
        assert.equal(
          (list.data as { meta: { total: number } }).meta.total,
          evidence.afterSeed.tables.personnel_profiles!.count,
        );
        assert.ok(Array.isArray(all.data));
        if (COMPANIONS) {
          const companions = await call('GET', '/api/v1/admin/personnel-companions', 200);
          assert.equal(
            (companions.data as { meta: { total: number } }).meta.total,
            evidence.afterSeed.tables.personnel_companions!.count,
          );
          await call('GET', '/api/v1/admin/personnel-companions/all', 400);
          await call(
            'GET',
            '/api/v1/admin/personnel-companions/all?parentId=01900000-0000-4000-8000-000000000001',
            404,
          );
          await call(
            'GET',
            '/api/v1/admin/personnel-companions/01900000-0000-4000-8000-000000000001',
            404,
          );
        }
        await call('GET', '/api/v1/admin/personnel/01900000-0000-4000-8000-000000000001', 404);
        for (const route of ['companies', 'cities', 'units', 'positions', 'fields', 'permissions'])
          await call('GET', `/api/v1/admin/${route}`, 200);
        const permissions = (await call('GET', '/api/v1/admin/permissions', 200)).data as Array<{
          slug: string;
        }>;
        assert.equal(permissions.filter((p) => p.slug.startsWith(PREFIX)).length, 4);
        const rotated = await call('POST', '/api/v1/admin/auth/refresh', 200, {
          refreshToken: tokens.refreshToken,
        });
        token = (rotated.data as { accessToken: string }).accessToken;
      } finally {
        if (token && ownSession) {
          // Revoke only the session created above, including both rotated refresh rows.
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
      evidence.final = await snapshot(client, ownSession);
      preserved(evidence.afterSeed, evidence.final);
      evidence.smoke = {
        requests,
        operations: operations.length,
        verifiedAt: new Date().toISOString(),
        url: base,
        sessionRevoked: true,
      };
      process.stdout.write(
        `${JSON.stringify({ phase, ...evidence.smoke, preservation: 'PASS' })}\n`,
      );
    }
    writeFileSync(PATH, JSON.stringify(evidence, null, 2));
  } finally {
    await client.end();
  }
}
void main().catch((error: unknown) => {
  process.stderr.write(
    `Personnel development verification failed: ${error instanceof Error ? error.message : 'unknown error'}\n`,
  );
  process.exitCode = 1;
});
