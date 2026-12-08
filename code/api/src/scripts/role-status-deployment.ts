/** Additive status migration, only after both preservation-gated cutovers are registered. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from 'pg';
import { CONTRACT_MIGRATION, validateTarget } from './identity-deployment';
import { ROLE_CONTRACT, assertRolePreservation, snapshotRoles } from './multi-role-deployment';
import { migrationNames, stageMigrationHistory, verifiedMigrationHistory } from './migration-history';

export const ROLE_STATUS_MIGRATION = '20261207003000_role_status';

export async function deployRoleStatus(
  connectionString: string,
  options: {
    target: 'isolated' | 'development';
    issuerStopped?: boolean;
    localPostgres?: boolean;
  },
) {
  const url = validateTarget(connectionString, options.target, options.localPostgres);
  if (options.target === 'development' && !options.issuerStopped)
    throw new Error('Development issuer must be stopped for role status deployment');
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const identity = (
      await client.query<{ database: string; schema: string }>(
        'SELECT current_database() AS database,current_schema() AS schema',
      )
    ).rows[0];
    if (identity?.database !== url.pathname.slice(1) || identity.schema !== 'public')
      throw new Error('Role status target identity mismatch');
    const applied = await verifiedMigrationHistory(client);
    if (!applied.includes(CONTRACT_MIGRATION) || !applied.includes(ROLE_CONTRACT))
      throw new Error('Complete the preservation-gated identity and role cutovers first');
    const pending = migrationNames().filter((name) => name <= ROLE_STATUS_MIGRATION && !applied.includes(name));
    if (!pending.length) return { applied: false, originalRowsPreserved: true };
    if (pending.length !== 1 || pending[0] !== ROLE_STATUS_MIGRATION)
      throw new Error('Unexpected pending migration; no changes applied');
    const before = await snapshotRoles(client, true);
    const parent = join(tmpdir(), 'opencode');
    mkdirSync(parent, { recursive: true });
    const stage = mkdtempSync(join(parent, 'role-status-'));
    try {
      const migrations = join(stage, 'migrations');
      stageMigrationHistory(migrations, ROLE_STATUS_MIGRATION, applied);
      const configuration = join(stage, 'prisma.config.ts');
      writeFileSync(
        configuration,
        `import {defineConfig} from ${JSON.stringify(resolve('node_modules/prisma/config.js').replaceAll('\\', '/'))}; export default defineConfig({schema:${JSON.stringify(resolve('prisma/schema.prisma'))},migrations:{path:${JSON.stringify(migrations)}},datasource:{url:process.env.DATABASE_URL!}});`,
      );
      const environment: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: connectionString };
      for (const key of Object.keys(environment))
        if (key.startsWith('PG') || key === 'SHADOW_DATABASE_URL') delete environment[key];
      try {
        execFileSync(
          process.execPath,
          [
            resolve('node_modules/prisma/build/index.js'),
            'migrate',
            'deploy',
            '--config',
            configuration,
          ],
          { cwd: resolve('.'), env: environment, stdio: 'pipe', timeout: 120000 },
        );
      } catch {
        throw new Error('Role status deployment failed; inspect journal privately before retry');
      }
    } finally {
      rmSync(stage, { recursive: true, force: true });
    }
    assertRolePreservation(before, await snapshotRoles(client, true));
    const invalid = await client.query('SELECT id FROM roles WHERE status IS DISTINCT FROM true');
    if (invalid.rowCount) throw new Error('Role status default validation failed');
    await verifiedMigrationHistory(client);
    return { applied: true, originalRowsPreserved: true };
  } finally {
    await client.end();
  }
}
