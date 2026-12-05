import { config } from 'dotenv';
import { Client } from 'pg';
import { existsSync, realpathSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ISOLATION_ERROR =
  '[e2e] TEST_DATABASE_URL must explicitly target localhost:55432/vachad_test in .env.test';

/** Never fall back to an inherited DATABASE_URL or to the development .env. */
export function loadTestEnvironment(): string {
  const result = config({ path: '.env.test', processEnv: {}, quiet: true });
  // Legacy DATABASE_URL is accepted only when read from this dedicated file.
  const dedicated = result.parsed?.TEST_DATABASE_URL ?? result.parsed?.DATABASE_URL;
  if (result.error || !dedicated) throw new Error(ISOLATION_ERROR);
  let url: URL;
  try {
    url = new URL(dedicated);
  } catch {
    throw new Error(ISOLATION_ERROR);
  }
  if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    url.port !== '55432' ||
    url.pathname !== '/vachad_test' ||
    !url.username ||
    url.hash ||
    [...url.searchParams].some(([key, value]) => key !== 'schema' || value !== 'public')
  ) {
    throw new Error(ISOLATION_ERROR);
  }
  const root = realpathSync(process.cwd());
  for (const [key, suffix] of [
    ['UPLOAD_PUBLIC_PATH', 'public'],
    ['UPLOAD_PRIVATE_PATH', 'private'],
  ] as const) {
    const configured = result.parsed?.[key];
    const expected = resolve(root, 'storage', 'test', suffix);
    if (!configured || resolve(configured) !== expected) {
      throw new Error(
        '[e2e] Dedicated upload paths must be storage/test/public and storage/test/private',
      );
    }
    for (const path of [resolve(root, 'storage'), resolve(root, 'storage/test'), expected]) {
      if (existsSync(path) && realpathSync(path) !== path) {
        throw new Error('[e2e] Dedicated upload paths must not redirect through symbolic links');
      }
    }
  }
  // PG* values can change client defaults. They are irrelevant to the dedicated URL.
  for (const key of Object.keys(process.env)) {
    if (key.startsWith('PG') || key === 'SHADOW_DATABASE_URL') delete process.env[key];
  }
  Object.assign(process.env, result.parsed, {
    DATABASE_URL: dedicated,
    NODE_ENV: 'test',
    OTP_PROVIDER: 'sms',
    OTP_FIXED_CODE: '',
  });
  const evidencePath = resolve(root, 'storage/test/identity-cutover.json');
  if (existsSync(evidencePath)) {
    const evidence = JSON.parse(readFileSync(evidencePath, 'utf8')) as {
      database?: string;
      cutoff?: string;
      phase?: string;
    };
    if (
      evidence.database !== 'vachad_test' ||
      !evidence.cutoff ||
      evidence.phase !== 'contract-verified'
    )
      throw new Error('[e2e] Identity migration evidence is incomplete');
    process.env.AUTH_LEGACY_CUTOFF = evidence.cutoff;
  }
  return dedicated;
}

/** Read-only identity check before migrations or any fixture writes. */
export async function verifyTestDatabaseIdentity(connectionString: string): Promise<void> {
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const result = await client.query<{ database: string; schema: string }>(
      'SELECT current_database() AS database, current_schema() AS schema',
    );
    if (result.rows[0]?.database !== 'vachad_test' || result.rows[0]?.schema !== 'public') {
      throw new Error('identity mismatch');
    }
  } catch {
    throw new Error(
      '[e2e] Dedicated test database identity verification failed; no migrations or fixtures were applied',
    );
  } finally {
    await client.end();
  }
}
