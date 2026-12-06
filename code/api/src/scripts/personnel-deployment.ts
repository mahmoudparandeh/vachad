/** Deploy only the ordinary additive personnel migration after the completed identity cutover. */
import { createHash } from 'node:crypto';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Client } from 'pg';

export const PERSONNEL_MIGRATION = '20261206010000_personnel_management';
export const COMPANION_MIGRATION = '20261206020000_personnel_companions';
const CONTRACT = '20261206002000_identity_contract';

export async function deployPersonnel(
  connectionString: string,
  migration: typeof PERSONNEL_MIGRATION | typeof COMPANION_MIGRATION = PERSONNEL_MIGRATION,
): Promise<{ applied: boolean }> {
  const url = new URL(connectionString);
  if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    url.port !== '55432' ||
    !['/vachad', '/vachad_test'].includes(url.pathname) ||
    [...url.searchParams].some(([key, value]) => key !== 'schema' || value !== 'public')
  )
    throw new Error('Personnel migration target refused');
  const client = new Client({ connectionString });
  await client.connect();
  let pending: boolean;
  const root = resolve('.');
  const history = new Map(
    readdirSync('prisma/migrations', { withFileTypes: true })
      .filter((item) => item.isDirectory())
      .map((item) => [item.name, resolve('prisma/migrations', item.name, 'migration.sql')]),
  );
  history.set(CONTRACT, resolve('prisma/controlled-migrations', CONTRACT, 'migration.sql'));
  try {
    const identity = await client.query<{ database: string; schema: string }>(
      'SELECT current_database() AS database, current_schema() AS schema',
    );
    if (
      identity.rows[0]?.database !== url.pathname.slice(1) ||
      identity.rows[0]?.schema !== 'public'
    )
      throw new Error('Personnel migration connected identity mismatch');
    const journal = await client.query<{
      migration_name: string;
      checksum: string;
      finished_at: Date | null;
      rolled_back_at: Date | null;
    }>('SELECT migration_name,checksum,finished_at,rolled_back_at FROM _prisma_migrations');
    const applied = new Set<string>();
    for (const row of journal.rows) {
      const file = history.get(row.migration_name);
      if (
        !file ||
        !row.finished_at ||
        row.rolled_back_at ||
        createHash('sha256').update(readFileSync(file)).digest('hex') !== row.checksum
      )
        throw new Error(`Personnel migration history mismatch: ${row.migration_name}`);
      applied.add(row.migration_name);
    }
    if (!applied.has(CONTRACT))
      throw new Error(
        'Identity contract must already be registered; personnel deployment never reruns the cutover',
      );
    const unapplied = [...history.keys()].filter((name) => !applied.has(name));
    if (unapplied.length && (unapplied.length !== 1 || unapplied[0] !== migration))
      throw new Error('Unexpected pending migration; no changes applied');
    pending = unapplied.length === 1;
  } finally {
    await client.end();
  }
  if (!pending) return { applied: false };
  const stage = mkdtempSync(join(process.env.LOCALAPPDATA!, 'Temp/opencode/personnel-stage-'));
  try {
    cpSync(resolve('prisma/migrations'), join(stage, 'migrations'), { recursive: true });
    // Include the byte-identical registered contract for history parity, without its gate.
    cpSync(resolve('prisma/controlled-migrations', CONTRACT), join(stage, 'migrations', CONTRACT), {
      recursive: true,
    });
    const config = join(stage, 'prisma.config.ts');
    writeFileSync(
      config,
      `import {defineConfig} from ${JSON.stringify(join(root, 'node_modules/prisma/config.js').replaceAll('\\', '/'))}; export default defineConfig({schema:${JSON.stringify(resolve('prisma/schema.prisma'))},migrations:{path:${JSON.stringify(join(stage, 'migrations'))}},datasource:{url:process.env.DATABASE_URL!}});`,
    );
    const env: NodeJS.ProcessEnv = { ...process.env, DATABASE_URL: connectionString };
    for (const key of Object.keys(env))
      if (key.startsWith('PG') || key === 'SHADOW_DATABASE_URL') delete env[key];
    execFileSync(
      process.execPath,
      [resolve('node_modules/prisma/build/index.js'), 'migrate', 'deploy', '--config', config],
      { cwd: root, env, stdio: 'pipe', timeout: 120000 },
    );
    return { applied: true };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
