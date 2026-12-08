/** Additive SMS deployment; it cannot run legacy cutovers or reset any data. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { config } from 'dotenv';
import { Client } from 'pg';
import { validateTarget } from './identity-deployment';
import { migrationNames, verifiedMigrationHistory } from './migration-history';
import { ROLE_STATUS_MIGRATION } from './role-status-deployment';

export const SMS_MIGRATION = '20261208000000_sms_gateway';

export async function deploySms(connectionString: string, options: { target: 'isolated' | 'development'; localPostgres?: boolean }) {
  const url = validateTarget(connectionString, options.target, options.localPostgres);
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const identity = (await client.query<{ database: string; schema: string }>('SELECT current_database() AS database,current_schema() AS schema')).rows[0];
    if (identity?.database !== url.pathname.slice(1) || identity.schema !== 'public') throw new Error('SMS migration target identity mismatch');
    const applied = await verifiedMigrationHistory(client);
    const pending = migrationNames().filter((name) => !applied.includes(name));
    if (!pending.length) return { applied: false, migration: SMS_MIGRATION };
    if (!applied.includes(ROLE_STATUS_MIGRATION) || pending.length !== 1 || pending[0] !== SMS_MIGRATION) throw new Error('SMS deployment requires verified preceding migrations and exactly one additive pending migration');
    const parent = join(tmpdir(), 'opencode');
    mkdirSync(parent, { recursive: true });
    const stage = mkdtempSync(join(parent, 'sms-'));
    try {
      const configuration = join(stage, 'prisma.config.ts');
      writeFileSync(configuration, `import {defineConfig} from ${JSON.stringify(resolve('node_modules/prisma/config.js').replaceAll('\\', '/'))}; export default defineConfig({schema:${JSON.stringify(resolve('prisma/schema.prisma'))},migrations:{path:${JSON.stringify(resolve('prisma/migrations'))}},datasource:{url:process.env.DATABASE_URL!}});`);
      const environment: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: connectionString };
      for (const key of Object.keys(environment)) if (key.startsWith('PG') || key === 'SHADOW_DATABASE_URL') delete environment[key];
      try {
        execFileSync(process.execPath, [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy', '--config', configuration], { cwd: resolve('.'), env: environment, stdio: 'pipe', timeout: 120000 });
      } catch { throw new Error('Additive SMS migration failed; inspect journal privately before retry'); }
    } finally { rmSync(stage, { recursive: true, force: true }); }
    await verifiedMigrationHistory(client);
    return { applied: true, migration: SMS_MIGRATION };
  } finally { await client.end(); }
}

async function main() {
  const args = process.argv.slice(2);
  const value = (flag: string) => args[args.indexOf(flag) + 1];
  if (!args.includes('--execute') || !args.includes('--env') || !args.includes('--target')) throw new Error('Explicit --execute, --env and --target are required');
  const target = value('--target');
  if (target !== 'development' && target !== 'isolated') throw new Error('Invalid SMS migration target');
  const envPath = value('--env');
  if (!envPath) throw new Error('Explicit --env path is required');
  const parsed = config({ path: envPath, processEnv: {}, quiet: true }).parsed;
  const connectionString = parsed?.TEST_DATABASE_URL ?? parsed?.DATABASE_URL;
  if (!connectionString) throw new Error('Explicit database configuration is required');
  const result = await deploySms(connectionString, { target, localPostgres: args.includes('--local-postgres') });
  process.stdout.write(JSON.stringify(result) + '\n');
}
if (require.main === module) main().catch(() => { process.stderr.write('SMS migration failed; no credentials printed; inspect history before retry\n'); process.exitCode = 1; });
