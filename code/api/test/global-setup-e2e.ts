import { resolve } from 'node:path';
import { deployIdentity } from '../src/scripts/identity-deployment';
import { deployRoles } from '../src/scripts/multi-role-deployment';
import { deployRoleStatus } from '../src/scripts/role-status-deployment';
import { deploySms } from '../src/scripts/sms-deployment';

import { loadTestEnvironment, verifyTestDatabaseIdentity } from './test-environment';

/** Fail closed before preparing the dedicated, disposable database. */
export default async function globalSetup(): Promise<void> {
  const databaseUrl = loadTestEnvironment();
  await verifyTestDatabaseIdentity(databaseUrl);

  try {
    const evidence = await deployIdentity(databaseUrl, {
      target: 'isolated',
      evidencePath: resolve('storage/test/identity-cutover.json'),
    });
    process.env.AUTH_LEGACY_CUTOFF = evidence.cutoff;
    await deployRoles(databaseUrl, {
      target: 'isolated',
      evidencePath: resolve('storage/test/multi-role-cutover.json'),
      contract: true,
      codeVerified: true,
    });
    await deployRoleStatus(databaseUrl, { target: 'isolated' });
    await deploySms(databaseUrl, { target: 'isolated' });
  } catch {
    throw new Error(
      '[e2e] Test database migration failed; inspect the dedicated database without exposing credentials',
    );
  }
}
