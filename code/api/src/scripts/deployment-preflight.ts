/** Container auto-deploy never performs an unverified historical cutover. */
import { Client } from 'pg';
import { CONTRACT_MIGRATION } from './identity-deployment';
import { ROLE_CONTRACT } from './multi-role-deployment';
import { ROLE_STATUS_MIGRATION } from './role-status-deployment';
import { migrationNames, verifiedMigrationHistory } from './migration-history';

export function assertAutomaticDeploymentReady(
  applied: readonly string[],
  history = migrationNames(),
) {
  if (![CONTRACT_MIGRATION, ROLE_CONTRACT].every((name) => applied.includes(name)))
    throw new Error(
      'Preservation-gated cutovers must be completed explicitly before container startup',
    );
  if (history.some((name) => !applied.includes(name) && name !== ROLE_STATUS_MIGRATION))
    throw new Error('Unreviewed pending migration; explicit guarded deployment required');
}
async function main() {
  if (!process.env.DATABASE_URL) throw new Error('Database configuration required');
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });
  try {
    await client.connect();
    assertAutomaticDeploymentReady(await verifiedMigrationHistory(client));
    process.stdout.write('Migration history preflight PASS\n');
  } finally {
    await client.end();
  }
}
if (require.main === module)
  main().catch(() => {
    process.stderr.write(
      'Migration preflight refused startup; complete guarded deployment and inspect history privately\n',
    );
    process.exitCode = 1;
  });
