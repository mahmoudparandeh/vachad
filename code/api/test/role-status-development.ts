/** Explicit local backup, isolated restore rehearsal, additive deploy and preservation proof. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { config } from 'dotenv';
import { Client } from 'pg';
import { validateTarget } from '../src/scripts/identity-deployment';
import {
  assertRolePreservation,
  snapshotRoles,
  type RoleSnapshot,
} from '../src/scripts/multi-role-deployment';
import { verifiedMigrationHistory } from '../src/scripts/migration-history';
import { deployRoleStatus, ROLE_STATUS_MIGRATION } from '../src/scripts/role-status-deployment';

const EVIDENCE = 'storage/role-status-development-verification.json';
const BACKUP = 'storage/role-status-before.dump';
const BIN = 'C:/Program Files/PostgreSQL/18/bin';
const CUTOFF = '2026-12-05T19:02:08.167Z';
interface Evidence {
  before: RoleSnapshot;
  files: string;
  cutoff: string;
  backupReadable: boolean;
  isolatedRestoreVerified?: boolean;
  applied?: boolean;
}
function fileDigest() {
  const digest = createHash('sha256');
  const walk = (path: string) => {
    if (!existsSync(path)) return;
    for (const entry of readdirSync(path, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      assert.ok(!entry.isSymbolicLink(), 'Unexpected storage symlink');
      const file = resolve(path, entry.name);
      if (entry.isDirectory()) walk(file);
      else {
        digest.update(file);
        digest.update(readFileSync(file));
      }
    }
  };
  walk('storage/public');
  walk('storage/private');
  return digest.digest('hex');
}
function pgEnvironment(url: URL): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  for (const key of Object.keys(environment)) if (key.startsWith('PG')) delete environment[key];
  return {
    ...environment,
    PGHOST: url.hostname,
    PGPORT: url.port,
    PGDATABASE: url.pathname.slice(1),
    PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password),
    PGSSLMODE: 'disable',
  };
}
async function main() {
  const phase = process.argv[2];
  assert.ok(
    ['backup', 'rehearse', 'migrate', 'verify'].includes(phase ?? ''),
    'Explicit phase required',
  );
  const env = config({ path: '.env', processEnv: {}, quiet: true }).parsed!;
  assert.equal(env.AUTH_LEGACY_CUTOFF, CUTOFF, 'Fixed legacy cutoff changed');
  const url = validateTarget(env.DATABASE_URL!, 'development', true);
  const client = new Client({ connectionString: env.DATABASE_URL!, connectionTimeoutMillis: 5000 });
  await client.connect();
  try {
    assert.equal(
      (await client.query<{ database: string }>('SELECT current_database() AS database')).rows[0]
        ?.database,
      'vachad',
    );
    await verifiedMigrationHistory(client);
    const save = (evidence: Evidence) =>
      writeFileSync(EVIDENCE, JSON.stringify(evidence, null, 2), { mode: 0o600 });
    if (phase === 'backup') {
      assert.ok(
        !existsSync(EVIDENCE) && !existsSync(BACKUP),
        'Never overwrite a preservation baseline',
      );
      const before = await snapshotRoles(client, true);
      execFileSync(resolve(BIN, 'pg_dump.exe'), ['--format=custom', '--file', resolve(BACKUP)], {
        env: pgEnvironment(url),
        stdio: 'pipe',
        timeout: 120000,
      });
      const listing = execFileSync(resolve(BIN, 'pg_restore.exe'), ['--list', resolve(BACKUP)], {
        stdio: 'pipe',
      }).toString();
      assert.ok(
        listing.includes('TABLE DATA public users') &&
          listing.includes('TABLE DATA public refresh_tokens'),
      );
      save({ before, files: fileDigest(), cutoff: CUTOFF, backupReadable: true });
      process.stdout.write(
        JSON.stringify({
          phase,
          backupReadable: true,
          migrations: before.tables._prisma_migrations?.length,
        }) + '\n',
      );
      return;
    }
    const evidence = JSON.parse(readFileSync(EVIDENCE, 'utf8')) as Evidence;
    assert.equal(evidence.cutoff, CUTOFF);
    assert.equal(fileDigest(), evidence.files, 'Original file bytes changed');
    assertRolePreservation(evidence.before, await snapshotRoles(client, true));
    if (phase === 'rehearse') {
      const test = config({ path: '.env.test', processEnv: {}, quiet: true }).parsed!;
      const origin = test.TEST_DATABASE_URL ?? test.DATABASE_URL!;
      validateTarget(origin, 'isolated');
      const admin = new Client({ connectionString: origin });
      await admin.connect();
      const database = `vachad_identity_test_${randomBytes(8).toString('hex')}`;
      const isolated = new URL(origin);
      isolated.pathname = `/${database}`;
      const restored = new Client({ connectionString: isolated.toString() });
      let created = false;
      try {
        await admin.query(`CREATE DATABASE "${database}"`);
        created = true;
        execFileSync(
          resolve(BIN, 'pg_restore.exe'),
          [
            '--no-owner',
            '--no-privileges',
            '--exit-on-error',
            '--dbname',
            database,
            resolve(BACKUP),
          ],
          { env: pgEnvironment(isolated), stdio: 'pipe', timeout: 120000 },
        );
        await restored.connect();
        assertRolePreservation(evidence.before, await snapshotRoles(restored, true));
        await deployRoleStatus(isolated.toString(), { target: 'isolated' });
        assertRolePreservation(evidence.before, await snapshotRoles(restored, true));
        evidence.isolatedRestoreVerified = true;
        save(evidence);
      } finally {
        await restored.end();
        if (created) await admin.query(`DROP DATABASE "${database}"`);
        await admin.end();
      }
      process.stdout.write(
        JSON.stringify({ phase, isolatedRestoreVerified: true, originalRowsPreserved: true }) +
          '\n',
      );
      return;
    }
    if (phase === 'migrate') {
      assert.ok(
        evidence.backupReadable && evidence.isolatedRestoreVerified,
        'Backup restore rehearsal required',
      );
      assert.ok(
        process.argv.includes('--issuer-stopped'),
        'Identified backend issuer must be stopped',
      );
      const result = await deployRoleStatus(env.DATABASE_URL!, {
        target: 'development',
        localPostgres: true,
        issuerStopped: true,
      });
      evidence.applied = result.applied;
      save(evidence);
    }
    assertRolePreservation(evidence.before, await snapshotRoles(client, true));
    const applied = await verifiedMigrationHistory(client);
    assert.ok(applied.includes(ROLE_STATUS_MIGRATION));
    assert.equal(fileDigest(), evidence.files);
    process.stdout.write(
      JSON.stringify({
        phase,
        migrations: applied.length,
        originalRowsPreserved: true,
        originalFilesPreserved: true,
        fixedCutoffPreserved: true,
      }) + '\n',
    );
  } finally {
    await client.end();
  }
}
void main().catch(() => {
  process.stderr.write(
    'Role status development verification failed; inspect privately without exposing configuration\n',
  );
  process.exitCode = 1;
});
