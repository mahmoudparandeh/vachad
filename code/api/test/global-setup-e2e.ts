import { execSync } from 'node:child_process';

import { loadTestEnvironment, verifyTestDatabaseIdentity } from './test-environment';

/** Fail closed before preparing the dedicated, disposable database. */
export default async function globalSetup(): Promise<void> {
  const databaseUrl = loadTestEnvironment();
  await verifyTestDatabaseIdentity(databaseUrl);

  const prismaBin =
    process.platform === 'win32' ? 'node_modules\\.bin\\prisma.cmd' : './node_modules/.bin/prisma';

  try {
    execSync(`"${prismaBin}" migrate deploy`, { stdio: 'pipe', env: process.env });
  } catch {
    throw new Error(
      '[e2e] Test database migration failed; inspect the dedicated database without exposing credentials',
    );
  }
}
