/** Controlled, preservation-gated migration. Merely importing this module never deploys. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Client } from 'pg';
import { config } from 'dotenv';
import { assessLegacyIdentities, type LegacyIdentity } from './identity-validation';
import { stageMigrationHistory, verifiedMigrationHistory } from './migration-history';

export const CONTRACT_MIGRATION = '20261206002000_identity_contract';
export const PRESERVED_TABLES = [
  'users',
  'roles',
  'permissions',
  'role_permissions',
  'sessions',
  'refresh_tokens',
  'otp_verifications',
  'auth_challenges',
  'files',
  'cities',
  'units',
  'positions',
  'fields',
  'companies',
  'company_representatives',
] as const;
const STRUCTURES = new Set([
  'cities',
  'units',
  'positions',
  'fields',
  'companies',
  'company_representatives',
  'files',
  'roles',
  'permissions',
  'role_permissions',
]);
interface Fingerprint {
  count: number;
  digest: string;
  rows: Array<{ id: string; hash: string }>;
  structure?: string;
}
export type IdentitySnapshot = Record<string, Fingerprint>;
export interface DeploymentEvidence {
  version: 1;
  database: string;
  host: string;
  port: string;
  cutoff: string;
  phase: 'preflight' | 'backfill-verified' | 'contract-verified';
  verifiedAt: string;
  before: IdentitySnapshot;
  after: IdentitySnapshot;
}
function sha(value: string) {
  return createHash('sha256').update(value).digest('hex');
}
export function validateTarget(
  connectionString: string,
  target: 'isolated' | 'development',
  localPostgres = false,
) {
  const url = new URL(connectionString);
  if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    !url.username ||
    (localPostgres && target !== 'development') ||
    url.port !== (localPostgres ? '5432' : '55432') ||
    !(target === 'isolated'
      ? /^\/vachad_(?:test|identity_test_[a-f0-9]{16})$/.test(url.pathname)
      : url.pathname === '/vachad') ||
    [...url.searchParams].some(([key, value]) => key !== 'schema' || value !== 'public') ||
    url.hash
  )
    throw new Error('Identity deployment target refused');
  return url;
}
export function validateCutoff(value: string): string {
  const time = Date.parse(value);
  if (!Number.isFinite(time) || new Date(time).toISOString() !== value || time > Date.now())
    throw new Error('A fixed past canonical UTC cutover timestamp is required');
  return value;
}
async function tableExists(client: Client, table: string) {
  return (
    (
      await client.query<{ present: boolean }>('SELECT to_regclass($1) IS NOT NULL AS present', [
        table,
      ])
    ).rows[0]?.present ?? false
  );
}
export async function identityPhase(client: Client) {
  if (!(await tableExists(client, 'users'))) return 'empty';
  const result = await client.query<{ column_name: string }>(
    "SELECT column_name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='users'",
  );
  const names = new Set(result.rows.map((row) => row.column_name));
  return names.has('national_code')
    ? names.has('person_id')
      ? 'expanded'
      : 'legacy'
    : 'contracted';
}
export async function preflightIdentities(client: Client) {
  const phase = await identityPhase(client);
  if (phase === 'contracted') {
    const invalid = await client.query<{ id: string }>(
      "SELECT u.id::text FROM users u LEFT JOIN persons p ON p.id=u.person_id WHERE u.deleted_at IS NULL AND u.status='ACTIVE' AND (p.id IS NULL OR p.deleted_at IS NOT NULL)",
    );
    if (invalid.rows.length)
      throw new Error(
        JSON.stringify(
          invalid.rows.map((row) => ({
            id: row.id,
            reason: 'ACTIVE_ACCOUNT_WITHOUT_ACTIVE_PERSON',
          })),
        ),
      );
    return;
  }
  if (phase === 'empty') return;
  const rows = (
    await client.query<LegacyIdentity>(
      'SELECT id::text,first_name,last_name,national_code,phone FROM users',
    )
  ).rows;
  const conflicts = assessLegacyIdentities(rows);
  if (conflicts.length) throw new Error(JSON.stringify(conflicts));
}
export async function snapshotIdentity(client: Client): Promise<IdentitySnapshot> {
  const phase = await identityPhase(client);
  const snapshot: IdentitySnapshot = {};
  for (const table of PRESERVED_TABLES) {
    if (!(await tableExists(client, table))) {
      snapshot[table] = { count: 0, digest: sha(''), rows: [] };
      continue;
    }
    let expression = 'to_jsonb(t)';
    let from = `"${table}" t`;
    if (table === 'users') {
      expression = "to_jsonb(t)-'person_id'";
      if (phase === 'contracted') {
        expression = `(${expression}) || jsonb_build_object('first_name',p.first_name,'last_name',p.last_name,'national_code',p.national_code,'phone',p.phone)`;
        from += ' LEFT JOIN persons p ON p.id=t.person_id';
      }
    } else if (
      ['sessions', 'refresh_tokens', 'otp_verifications', 'auth_challenges'].includes(table)
    )
      expression = "to_jsonb(t)-'website_user_id'";
    const rows = (
      await client.query<{ id: string; canonical: string }>(
        `SELECT t.id::text AS id,(${expression})::text AS canonical FROM ${from} ORDER BY t.id`,
      )
    ).rows.map((row) => ({ id: row.id, hash: sha(row.canonical) }));
    const fingerprint: Fingerprint = {
      count: rows.length,
      rows,
      digest: sha(rows.map((row) => `${row.id}:${row.hash}`).join('\n')),
    };
    if (STRUCTURES.has(table)) {
      const columns = (
        await client.query(
          'SELECT column_name,data_type,udt_name,is_nullable,column_default,character_maximum_length,datetime_precision FROM information_schema.columns WHERE table_schema=current_schema() AND table_name=$1 ORDER BY ordinal_position',
          [table],
        )
      ).rows;
      const indexes = (
        await client.query(
          'SELECT indexname,indexdef FROM pg_indexes WHERE schemaname=current_schema() AND tablename=$1 ORDER BY indexname',
          [table],
        )
      ).rows;
      const constraints = (
        await client.query(
          'SELECT conname,pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid=to_regclass($1) ORDER BY conname',
          [table],
        )
      ).rows;
      fingerprint.structure = sha(JSON.stringify({ columns, indexes, constraints }));
    }
    snapshot[table] = fingerprint;
  }
  return snapshot;
}
export function assertPreserved(before: IdentitySnapshot, after: IdentitySnapshot): void {
  const errors: Array<{ table: string; reason: string; ids?: string[] }> = [];
  for (const table of PRESERVED_TABLES) {
    const left = before[table];
    const right = after[table];
    if (!left || !right || left.count !== right.count || left.digest !== right.digest) {
      const hashes = new Map(right?.rows.map((row) => [row.id, row.hash]));
      errors.push({
        table,
        reason: 'ROW_PRESERVATION_MISMATCH',
        ids: left?.rows.filter((row) => hashes.get(row.id) !== row.hash).map((row) => row.id) ?? [],
      });
    }
    if (left?.structure && left.structure !== right?.structure)
      errors.push({ table, reason: 'STRUCTURE_PRESERVATION_MISMATCH' });
  }
  if (errors.length) throw new Error(JSON.stringify(errors));
}
export async function verifyBackfill(client: Client): Promise<void> {
  const mismatch = await client.query<{
    id: string;
  }>(`SELECT u.id::text FROM users u LEFT JOIN persons p ON p.id=u.person_id WHERE p.id IS NULL OR
    ROW(p.first_name,p.last_name,p.national_code,p.phone,p.created_at,p.updated_at,p.deleted_at)
    IS DISTINCT FROM ROW(u.first_name,u.last_name,u.national_code,u.phone,u.created_at,u.updated_at,u.deleted_at)`);
  if (mismatch.rows.length)
    throw new Error(
      JSON.stringify(mismatch.rows.map((row) => ({ id: row.id, reason: 'PERSON_COPY_MISMATCH' }))),
    );
  const counts = (
    await client.query<{
      valid: boolean;
    }>(`SELECT (SELECT count(*) FROM persons)=(SELECT count(*) FROM users)
    AND NOT EXISTS(SELECT 1 FROM website_users) AND NOT EXISTS(SELECT 1 FROM personnel_profiles) AND NOT EXISTS(SELECT 1 FROM person_relationships) AS valid`)
  ).rows[0];
  if (!counts?.valid)
    throw new Error('Backfill created unexpected identity/account/personnel rows');
  for (const table of ['sessions', 'refresh_tokens', 'otp_verifications', 'auth_challenges']) {
    const invalid = await client.query(
      `SELECT id FROM ${table} WHERE (user_id IS NULL)=(website_user_id IS NULL)`,
    );
    if (invalid.rows.length) throw new Error(`Owner validation failed: ${table}`);
  }
}
async function readOnly<T>(connectionString: string, work: (client: Client) => Promise<T>) {
  const client = new Client({
    connectionString,
    connectionTimeoutMillis: 5000,
    options: '-c default_transaction_read_only=on -c statement_timeout=30000',
  });
  try {
    await client.connect();
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const result = await work(client);
    await client.query('ROLLBACK');
    return result;
  } finally {
    await client.end();
  }
}
function deployPrisma(connectionString: string, includeContract: boolean, applied: string[]) {
  const root = resolve('.');
  const tempRoot = join(tmpdir(), 'opencode');
  mkdirSync(tempRoot, { recursive: true });
  const stage = mkdtempSync(join(tempRoot, 'identity-stage-'));
  try {
    const migrations = join(stage, 'migrations');
    stageMigrationHistory(
      migrations,
      '20261206020000_personnel_companions',
      applied,
      includeContract ? [] : [CONTRACT_MIGRATION],
    );
    const configPath = join(stage, 'prisma.config.ts');
    writeFileSync(
      configPath,
      `import { defineConfig } from ${JSON.stringify(join(root, 'node_modules/prisma/config.js').replace(/\\/g, '/'))};\nexport default defineConfig({schema:${JSON.stringify(join(root, 'prisma/schema.prisma'))},migrations:{path:${JSON.stringify(migrations)}},datasource:{url:process.env.DATABASE_URL!}});\n`,
    );
    const url = new URL(connectionString);
    if (includeContract)
      url.searchParams.set('options', '-c vachad.identity_contract_gate=preservation-verified');
    const environment: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: url.toString() };
    for (const key of Object.keys(environment))
      if (key.startsWith('PG') || key === 'SHADOW_DATABASE_URL') delete environment[key];
    execFileSync(
      process.execPath,
      [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy', '--config', configPath],
      { cwd: root, env: environment, stdio: 'pipe', timeout: 120000 },
    );
  } catch {
    throw new Error(
      'Controlled Prisma deployment failed; inspect migration status privately; do not retry blindly',
    );
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
export async function deployIdentity(
  connectionString: string,
  options: {
    target: 'isolated' | 'development';
    evidencePath: string;
    cutoff?: string;
    issuerStopped?: boolean;
    localPostgres?: boolean;
  },
): Promise<DeploymentEvidence> {
  const url = validateTarget(connectionString, options.target, options.localPostgres);
  if (options.target === 'development' && !options.issuerStopped)
    throw new Error('Development issuer must be stopped before deployment');
  const previous = existsSync(options.evidencePath)
    ? (JSON.parse(readFileSync(options.evidencePath, 'utf8')) as DeploymentEvidence)
    : null;
  if (
    previous &&
    (previous.database !== url.pathname.slice(1) ||
      previous.host !== url.hostname ||
      previous.port !== url.port)
  )
    throw new Error('Evidence belongs to a different database');
  const cutoff = validateCutoff(
    options.cutoff ??
      previous?.cutoff ??
      (options.target === 'isolated' ? new Date().toISOString() : ''),
  );
  if (previous && cutoff !== previous.cutoff)
    throw new Error('Cutover timestamp is immutable; existing evidence differs');
  const initial = await readOnly(connectionString, async (client) => {
    await preflightIdentities(client);
    return {
      phase: await identityPhase(client),
      snapshot: await snapshotIdentity(client),
      applied: await verifiedMigrationHistory(client),
    };
  });
  if (initial.phase === 'contracted' && !initial.applied.includes(CONTRACT_MIGRATION))
    throw new Error(
      'Contracted schema lacks the registered identity contract; inspect history privately',
    );
  const identity = await readOnly(
    connectionString,
    async (client) =>
      (
        await client.query<{ database: string; schema: string }>(
          'SELECT current_database() AS database,current_schema() AS schema',
        )
      ).rows[0],
  );
  if (identity?.database !== url.pathname.slice(1) || identity.schema !== 'public')
    throw new Error('Connected database identity mismatch');
  const baseline =
    previous && previous.phase !== 'contract-verified' ? previous.before : initial.snapshot;
  const evidence: DeploymentEvidence = {
    version: 1,
    database: identity.database,
    host: url.hostname,
    port: url.port,
    cutoff,
    phase: 'preflight',
    verifiedAt: new Date().toISOString(),
    before: baseline,
    after: initial.snapshot,
  };
  const save = () => {
    mkdirSync(dirname(resolve(options.evidencePath)), { recursive: true });
    writeFileSync(options.evidencePath, JSON.stringify(evidence, null, 2), { mode: 0o600 });
  };
  save();
  if (initial.phase !== 'contracted') {
    deployPrisma(connectionString, false, initial.applied);
    evidence.after = await readOnly(connectionString, async (client) => {
      await preflightIdentities(client);
      await verifyBackfill(client);
      return snapshotIdentity(client);
    });
    assertPreserved(evidence.before, evidence.after);
    evidence.phase = 'backfill-verified';
    evidence.verifiedAt = new Date().toISOString();
    save();
  }
  // Pending contract SQL is staged only after the external gate above passes.
  if (initial.phase !== 'contracted') deployPrisma(connectionString, true, initial.applied);
  evidence.after = await readOnly(connectionString, async (client) => {
    if ((await identityPhase(client)) !== 'contracted')
      throw new Error('Contract did not complete');
    await preflightIdentities(client);
    return snapshotIdentity(client);
  });
  assertPreserved(evidence.before, evidence.after);
  evidence.phase = 'contract-verified';
  evidence.verifiedAt = new Date().toISOString();
  save();
  return evidence;
}

async function main() {
  const args = process.argv.slice(2);
  const value = (flag: string) => {
    const index = args.indexOf(flag);
    return index >= 0 ? args[index + 1] : undefined;
  };
  const target = value('--target');
  if (target !== 'isolated' && target !== 'development')
    throw new Error('--target isolated|development is required');
  const envPath = value('--env');
  if (!envPath) throw new Error('--env must explicitly name the configuration file');
  const parsed = config({ path: envPath, processEnv: {}, quiet: true }).parsed;
  const connectionString = parsed?.TEST_DATABASE_URL ?? parsed?.DATABASE_URL;
  if (!connectionString) throw new Error('Explicit database configuration is required');
  const localPostgres = args.includes('--local-postgres');
  validateTarget(connectionString, target, localPostgres);
  if (!args.includes('--execute')) {
    await readOnly(connectionString, preflightIdentities);
    process.stdout.write('Read-only identity preflight PASS; no deployment performed\n');
    return;
  }
  const evidencePath = value('--evidence');
  if (!evidencePath) throw new Error('--evidence is required');
  const cutoff = value('--cutoff');
  const evidence = await deployIdentity(connectionString, {
    target,
    evidencePath,
    ...(cutoff ? { cutoff } : {}),
    issuerStopped: args.includes('--issuer-stopped'),
    localPostgres,
  });
  process.stdout.write(
    JSON.stringify({
      phase: evidence.phase,
      database: evidence.database,
      cutoff: evidence.cutoff,
      counts: Object.fromEntries(
        Object.entries(evidence.after).map(([table, data]) => [table, data.count]),
      ),
    }) + '\n',
  );
}
if (require.main === module)
  main().catch((error: unknown) => {
    process.stderr.write(
      `[identity] ${error instanceof Error ? error.message : 'Deployment failed'}\n`,
    );
    process.exitCode = 1;
  });
