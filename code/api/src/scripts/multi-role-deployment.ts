/** Preservation-gated additive/backfill deployment; import has no side effects. */
import { createHash } from 'node:crypto';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { Client } from 'pg';
import { validateTarget, CONTRACT_MIGRATION as IDENTITY_CONTRACT } from './identity-deployment';

export const ROLE_EXPAND = '20261207000000_multi_role_expand';
export const ROLE_BACKFILL = '20261207001000_multi_role_backfill';
export const ROLE_CONTRACT = '20261207002000_multi_role_contract';
type Rows = Record<string, Array<{ id: string; hash: string }>>;
export interface RoleSnapshot {
  tables: Rows;
  assignments: Array<{ userId: string; roleId: string }>;
}
const digest = (value: string) => createHash('sha256').update(value).digest('hex');

export async function snapshotRoles(client: Client): Promise<RoleSnapshot> {
  const names = (
    await client.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename",
    )
  ).rows;
  const tables: Rows = {};
  const legacy =
    (
      await client.query(
        "SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='users' AND column_name='role_id'",
      )
    ).rowCount !== 0;
  for (const { tablename } of names) {
    if (!/^[a-z_]+$/.test(tablename)) throw new Error('Unexpected table identifier');
    const expression =
      tablename === 'users'
        ? "to_jsonb(t)-'role_id'"
        : tablename === 'sessions'
          ? "to_jsonb(t)-'active_role_id'"
          : tablename === 'auth_challenges'
            ? "to_jsonb(t)-'session_id'"
            : 'to_jsonb(t)';
    const rows = (
      await client.query<{ id: string; canonical: string }>(
        `SELECT t.id::text AS id,(${expression})::text AS canonical FROM "${tablename}" t ORDER BY t.id`,
      )
    ).rows;
    tables[tablename] = rows.map((row) => ({ id: row.id, hash: digest(row.canonical) }));
  }
  const assignments = legacy
    ? (
        await client.query<{ userId: string; roleId: string }>(
          'SELECT id::text AS "userId",role_id::text AS "roleId" FROM users ORDER BY id',
        )
      ).rows
    : [];
  return { tables, assignments };
}

export function assertRolePreservation(before: RoleSnapshot, after: RoleSnapshot) {
  for (const [table, rows] of Object.entries(before.tables)) {
    const current = new Map(after.tables[table]?.map((row) => [row.id, row.hash]));
    if (
      rows.some((row) => current.get(row.id) !== row.hash) ||
      (table !== '_prisma_migrations' && rows.length !== after.tables[table]?.length)
    )
      throw new Error(`MULTI_ROLE_ROW_PRESERVATION_MISMATCH:${table}`);
  }
}

export async function verifyRoleBackfill(client: Client, before: RoleSnapshot) {
  for (const assignment of before.assignments) {
    const rows = await client.query(
      'SELECT id FROM user_roles WHERE user_id=$1::uuid AND role_id=$2::uuid AND deleted_at IS NULL',
      [assignment.userId, assignment.roleId],
    );
    if (rows.rowCount !== 1) throw new Error('MULTI_ROLE_BACKFILL_INCOMPLETE');
  }
  const invalid = await client.query(
    'SELECT id FROM sessions WHERE website_user_id IS NOT NULL AND active_role_id IS NOT NULL',
  );
  if (invalid.rowCount) throw new Error('MULTI_ROLE_WEBSITE_CONTEXT_INVALID');
}

/** Existing migration source is copied unchanged; contract appears only after gates. */
function deploy(connectionString: string, contract: boolean) {
  const stage = mkdtempSync(join(tmpdir(), 'opencode', 'roles-stage-'));
  try {
    const migrations = join(stage, 'migrations');
    cpSync(resolve('prisma/migrations'), migrations, { recursive: true });
    for (const name of [
      IDENTITY_CONTRACT,
      ROLE_EXPAND,
      ROLE_BACKFILL,
      ...(contract ? [ROLE_CONTRACT] : []),
    ])
      cpSync(resolve('prisma/controlled-migrations', name), join(migrations, name), {
        recursive: true,
      });
    const configuration = join(stage, 'prisma.config.ts');
    writeFileSync(
      configuration,
      `import { defineConfig } from ${JSON.stringify(resolve('node_modules/prisma/config.js').replace(/\\/g, '/'))};\nexport default defineConfig({schema:${JSON.stringify(resolve('prisma/schema.prisma'))},migrations:{path:${JSON.stringify(migrations)}},datasource:{url:process.env.DATABASE_URL!}});\n`,
    );
    const url = new URL(connectionString);
    if (contract)
      url.searchParams.set('options', '-c vachad.multi_role_contract_gate=preservation-verified');
    const environment: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: url.toString() };
    for (const key of Object.keys(environment))
      if (key.startsWith('PG') || key === 'SHADOW_DATABASE_URL') delete environment[key];
    execFileSync(
      process.execPath,
      [
        resolve('node_modules/prisma/build/index.js'),
        'migrate',
        'deploy',
        '--config',
        configuration,
      ],
      {
        cwd: resolve('.'),
        env: environment,
        stdio: 'pipe',
        timeout: 120000,
      },
    );
  } catch {
    throw new Error('Controlled role deployment failed; inspect journal privately before retry');
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

export async function deployRoles(
  connectionString: string,
  options: {
    target: 'isolated' | 'development';
    evidencePath: string;
    issuerStopped?: boolean;
    contract?: boolean;
    codeVerified?: boolean;
    localPostgres?: boolean;
  },
) {
  const url = validateTarget(connectionString, options.target, options.localPostgres);
  if (options.target === 'development' && !options.issuerStopped)
    throw new Error('Development issuer must be stopped for role deployment');
  if (options.contract && !options.codeVerified)
    throw new Error('Contract requires verified application and tests');
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const identity = (
      await client.query<{ database: string; schema: string }>(
        'SELECT current_database() AS database,current_schema() AS schema',
      )
    ).rows[0];
    if (identity?.database !== url.pathname.slice(1) || identity.schema !== 'public')
      throw new Error('Role deployment target identity mismatch');
    const before = await snapshotRoles(client);
    const checksums: Record<string, string> = {};
    for (const folder of ['prisma/migrations', 'prisma/controlled-migrations'])
      for (const name of readdirSync(folder)) {
        if (!/^\d/.test(name)) continue;
        checksums[name] = digest(readFileSync(join(folder, name, 'migration.sql'), 'utf8'));
      }
    const journal = (
      await client.query<{ migration_name: string; checksum: string }>(
        'SELECT migration_name,checksum FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL',
      )
    ).rows;
    if (journal.some((row) => checksums[row.migration_name] !== row.checksum))
      throw new Error('Applied migration checksum mismatch');
    const evidence = {
      database: identity.database,
      phase: 'preflight',
      before,
      after: before,
      checksums,
    };
    mkdirSync(resolve(options.evidencePath, '..'), { recursive: true });
    const save = () =>
      writeFileSync(options.evidencePath, JSON.stringify(evidence, null, 2), { mode: 0o600 });
    save();
    deploy(connectionString, false);
    await verifyRoleBackfill(client, before);
    evidence.after = await snapshotRoles(client);
    assertRolePreservation(before, evidence.after);
    evidence.phase = 'backfill-verified';
    save();
    if (options.contract) {
      deploy(connectionString, true);
      await verifyRoleBackfill(client, before);
      evidence.after = await snapshotRoles(client);
      assertRolePreservation(before, evidence.after);
      evidence.phase = 'contract-verified';
      save();
    }
    return evidence;
  } finally {
    await client.end();
  }
}
