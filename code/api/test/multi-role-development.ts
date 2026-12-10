/** Explicit development preservation, backup, controlled migration and owned-session smoke. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Client } from 'pg';
import { validateTarget } from '../src/scripts/identity-deployment';
import {
  deployRoles,
  snapshotRoles,
  verifyRoleBackfill,
  type RoleSnapshot,
} from '../src/scripts/multi-role-deployment';

const PATH = 'storage/multi-role-development-verification.json';
const BACKUP = 'storage/multi-role-before.dump';
interface Evidence {
  recordedAt: string;
  cutoff: string;
  before: RoleSnapshot;
  files: string;
  backupReadable: boolean;
  stage?: string;
  smoke?: {
    requests: number;
    operations: number;
    ownSessionsRevoked: boolean;
    selectedPermissionsVerified: boolean;
    multipleAssignedRoles: boolean;
  };
}
function filesDigest() {
  const hash = createHash('sha256');
  const walk = (path: string) => {
    if (!existsSync(path)) return;
    for (const item of readdirSync(path, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const target = resolve(path, item.name);
      assert.ok(!item.isSymbolicLink(), 'Unexpected storage symlink');
      if (item.isDirectory()) walk(target);
      else {
        hash.update(target);
        hash.update(readFileSync(target));
      }
    }
  };
  walk('storage/public');
  walk('storage/private');
  return hash.digest('hex');
}
async function preserved(client: Client, evidence: Evidence) {
  const current = await snapshotRoles(client);
  for (const [table, rows] of Object.entries(evidence.before.tables)) {
    const hashes = new Map(current.tables[table]?.map((row) => [row.id, row.hash]));
    assert.ok(
      rows.every((row) => hashes.get(row.id) === row.hash),
      `Original ${table} changed`,
    );
    if (!['_prisma_migrations', 'sessions', 'refresh_tokens', 'auth_challenges'].includes(table))
      assert.equal(current.tables[table]?.length, rows.length, `Unexpected ${table} rows`);
  }
  assert.equal(filesDigest(), evidence.files, 'Original file bytes changed');
  const expanded = await client.query(
    "SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='sessions' AND column_name='active_role_id'",
  );
  if (expanded.rowCount) {
    const assignedOriginalSessions = await client.query(
      'SELECT id FROM sessions WHERE id=ANY($1::uuid[]) AND active_role_id IS NOT NULL',
      [evidence.before.tables.sessions?.map((row) => row.id) ?? []],
    );
    assert.equal(assignedOriginalSessions.rowCount, 0, 'Original session was assigned a role');
  }
  return current;
}
async function main() {
  const phase = process.argv[2];
  assert.ok(
    ['snapshot', 'expand', 'contract', 'smoke', 'verify'].includes(phase ?? ''),
    'Expected explicit phase',
  );
  const env = config({ path: '.env', processEnv: {}, quiet: true }).parsed!;
  assert.equal(env.AUTH_LEGACY_CUTOFF, '2026-12-05T19:02:08.167Z');
  const url = validateTarget(env.DATABASE_URL!, 'development');
  const client = new Client({
    connectionString: env.DATABASE_URL!,
    ssl: false,
    connectionTimeoutMillis: 5000,
  });
  await client.connect();
  try {
    assert.equal(
      (await client.query<{ database: string }>('SELECT current_database() AS database')).rows[0]
        ?.database,
      'vachad',
    );
    mkdirSync('storage', { recursive: true });
    const save = (evidence: Evidence) =>
      writeFileSync(PATH, JSON.stringify(evidence, null, 2), { mode: 0o600 });
    if (phase === 'snapshot') {
      assert.ok(
        !existsSync(PATH) && !existsSync(BACKUP),
        'Preservation baseline must never be overwritten',
      );
      await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
      const before = await snapshotRoles(client);
      await client.query('ROLLBACK');
      const directory = 'C:/Program Files/PostgreSQL/18/bin';
      const backupEnv: NodeJS.ProcessEnv = {
        ...process.env,
        PGHOST: url.hostname,
        PGPORT: url.port,
        PGDATABASE: 'vachad',
        PGUSER: decodeURIComponent(url.username),
        PGPASSWORD: decodeURIComponent(url.password),
        PGSSLMODE: 'disable',
      };
      execFileSync(
        resolve(directory, 'pg_dump.exe'),
        ['--format=custom', '--file', resolve(BACKUP)],
        { env: backupEnv, stdio: 'pipe', timeout: 120000 },
      );
      const listing = execFileSync(
        resolve(directory, 'pg_restore.exe'),
        ['--list', resolve(BACKUP)],
        { stdio: 'pipe', timeout: 30000 },
      ).toString();
      assert.ok(
        listing.includes('TABLE DATA public users') &&
          listing.includes('TABLE DATA public refresh_tokens'),
        'Backup table inventory unreadable',
      );
      const evidence: Evidence = {
        recordedAt: new Date().toISOString(),
        cutoff: env.AUTH_LEGACY_CUTOFF,
        before,
        files: filesDigest(),
        backupReadable: true,
      };
      save(evidence);
      process.stdout.write(
        JSON.stringify({
          phase,
          originalTables: Object.keys(before.tables).length,
          originalMigrations: before.tables._prisma_migrations?.length,
          backupReadable: true,
          restoreRehearsed: false,
        }) + '\n',
      );
      return;
    }
    const evidence = JSON.parse(readFileSync(PATH, 'utf8')) as Evidence;
    assert.equal(evidence.cutoff, env.AUTH_LEGACY_CUTOFF);
    await preserved(client, evidence);
    if (phase === 'expand' || phase === 'contract') {
      assert.ok(
        process.argv.includes('--issuer-stopped'),
        'Identified old API issuer must be stopped first',
      );
      const result = await deployRoles(env.DATABASE_URL!, {
        target: 'development',
        evidencePath: 'storage/multi-role-migration-evidence.json',
        issuerStopped: true,
        ...(phase === 'contract'
          ? { contract: true, codeVerified: process.argv.includes('--code-and-tests-verified') }
          : {}),
      });
      await verifyRoleBackfill(client, evidence.before);
      await preserved(client, evidence);
      evidence.stage = result.phase;
      save(evidence);
      process.stdout.write(
        JSON.stringify({ phase, stage: result.phase, originalRowsPreserved: true }) + '\n',
      );
      return;
    }
    await verifyRoleBackfill(client, evidence.before);
    if (phase === 'verify') {
      process.stdout.write(
        JSON.stringify({
          phase,
          originalRowsPreserved: true,
          originalFilesPreserved: true,
          migrations: (await snapshotRoles(client)).tables._prisma_migrations?.length,
        }) + '\n',
      );
      return;
    }
    assert.equal(
      evidence.stage,
      'contract-verified',
      'Controlled migration must complete before smoke',
    );
    let requests = 0;
    let accessToken: string | undefined;
    const ownSessions: string[] = [];
    const call = async (
      method: string,
      path: string,
      expected: number,
      body?: unknown,
      token = accessToken,
    ) => {
      const response = await fetch('http://127.0.0.1:5555' + path, {
        method,
        headers: {
          'content-type': 'application/json',
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(15000),
      });
      requests++;
      assert.equal(response.status, expected, `${method} ${path}`);
      return (await response.json()) as {
        data: Record<string, unknown>;
        paths?: Record<string, Record<string, { operationId: string }>>;
      };
    };
    const spec = await call('GET', '/swagger-json', 200);
    assert.deepEqual(spec, JSON.parse(readFileSync('openapi.json', 'utf8')));
    const operations = Object.values(spec.paths!).flatMap((item) =>
      ['get', 'post', 'patch', 'put', 'delete'].flatMap((method) =>
        item[method] ? [item[method]] : [],
      ),
    );
      assert.equal(operations.length, 98);
    assert.equal(
      operations.length,
      new Set(operations.map((operation) => operation.operationId)).size,
    );
    await call('GET', '/api/v1/health', 200);
    const primary = (
      await call('POST', '/api/v1/admin/auth/login/password', 200, {
        nationalCode: env.ADMIN_NATIONAL_CODE,
        password: env.ADMIN_PASSWORD,
      })
    ).data;
    assert.equal(primary.requiresRoleSelection, true);
    assert.equal('accessToken' in primary, false);
    assert.equal('refreshToken' in primary, false);
    const roles = primary.roles as Array<{ id: string }>;
    assert.ok(roles[0]);
    await call('GET', '/api/v1/admin/auth/me', 401, undefined, primary.selectionToken as string);
    let currentRefresh: string | undefined;
    try {
      const selected = (
        await call('POST', '/api/v1/admin/auth/select-role', 200, {
          selectionToken: primary.selectionToken,
          roleId: roles[0].id,
        })
      ).data;
      accessToken = selected.accessToken as string;
      currentRefresh = selected.refreshToken as string;
      const claims = JSON.parse(
        Buffer.from(accessToken.split('.')[1]!, 'base64url').toString(),
      ) as { sid: string; activeRoleId: string };
      assert.ok(
        !evidence.before.tables.sessions?.some((row) => row.id === claims.sid),
        'Refusing cleanup of an original session',
      );
      ownSessions.push(claims.sid);
      assert.equal(claims.activeRoleId, roles[0].id);
      assert.equal((selected.activeRole as { id: string }).id, roles[0].id);
      await call('POST', '/api/v1/admin/auth/select-role', 401, {
        selectionToken: primary.selectionToken,
        roleId: roles[0].id,
      });
      const me = (await call('GET', '/api/v1/admin/auth/me', 200)).data;
      assert.equal((me.activeRole as { id: string }).id, roles[0].id);
      assert.equal('role' in me, false);
      const permissionRows = await client.query<{ slug: string }>(
        'SELECT p.slug FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id WHERE rp.role_id=$1::uuid AND rp.deleted_at IS NULL AND p.deleted_at IS NULL ORDER BY p.slug',
        [roles[0].id],
      );
      assert.deepEqual(
        [...(me.permissions as string[])].sort(),
        permissionRows.rows.map((row) => row.slug).sort(),
      );
      const available = (await call('GET', '/api/v1/admin/auth/available-roles', 200))
        .data as unknown as Array<{ id: string }>;
      assert.deepEqual(
        available.map((role) => role.id).sort(),
        roles.map((role) => role.id).sort(),
      );
      await call('GET', '/api/v1/website/auth/me', 401);
      await call('POST', '/api/v1/website/auth/refresh', 401, { refreshToken: currentRefresh });
      for (const resource of [
        'users',
        'companies',
        'cities',
        'units',
        'positions',
        'fields',
        'permissions',
        'personnel',
        'personnel-companions',
      ])
        await call('GET', `/api/v1/admin/${resource}`, 200);
      const refreshed = (
        await call('POST', '/api/v1/admin/auth/refresh', 200, { refreshToken: currentRefresh })
      ).data;
      accessToken = refreshed.accessToken as string;
      currentRefresh = refreshed.refreshToken as string;
      if (roles[1]) {
        const switched = (
          await call('POST', '/api/v1/admin/auth/switch-role', 200, { roleId: roles[1].id })
        ).data;
        await call('GET', '/api/v1/admin/auth/me', 401, undefined, accessToken);
        accessToken = switched.accessToken as string;
        currentRefresh = switched.refreshToken as string;
      }
      await call('GET', '/api/v1/admin/auth/me', 200);
      await call('POST', '/api/v1/admin/auth/logout', 200);
      await call('POST', '/api/v1/admin/auth/refresh', 401, { refreshToken: currentRefresh });
    } finally {
      for (const id of ownSessions) {
        await client.query(
          'UPDATE sessions SET revoked_at=coalesce(revoked_at,now()) WHERE id=$1::uuid',
          [id],
        );
        await client.query(
          'UPDATE refresh_tokens SET revoked_at=coalesce(revoked_at,now()) WHERE session_id=$1::uuid AND revoked_at IS NULL',
          [id],
        );
      }
    }
    await preserved(client, evidence);
    evidence.smoke = {
      requests,
      operations: operations.length,
      ownSessionsRevoked: true,
      selectedPermissionsVerified: true,
      multipleAssignedRoles: roles.length > 1,
    };
    save(evidence);
    process.stdout.write(
      JSON.stringify({
        phase,
        ...evidence.smoke,
        originalRowsPreserved: true,
        originalFilesPreserved: true,
      }) + '\n',
    );
  } finally {
    await client.end();
  }
}
main().catch((error: unknown) => {
  process.stderr.write(
    `[multi-role-development] ${error instanceof assert.AssertionError ? error.message : 'Verification failed; inspect locally without exposing credentials'}\n`,
  );
  process.exitCode = 1;
});
