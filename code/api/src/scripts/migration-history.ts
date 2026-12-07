/** One canonical history; staging limits pending SQL without changing applied files. */
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Client } from 'pg';

export function migrationNames(): string[] {
  return readdirSync(resolve('prisma/migrations'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d/.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

export async function verifiedMigrationHistory(client: Client): Promise<string[]> {
  const present = await client.query<{ present: boolean }>(
    "SELECT to_regclass('_prisma_migrations') IS NOT NULL AS present",
  );
  if (!present.rows[0]?.present) return [];
  const journal = await client.query<{
    migration_name: string;
    checksum: string;
    finished_at: Date | null;
    rolled_back_at: Date | null;
  }>('SELECT migration_name,checksum,finished_at,rolled_back_at FROM _prisma_migrations');
  const names = new Set(migrationNames());
  const applied: string[] = [];
  for (const row of journal.rows) {
    if (row.rolled_back_at) continue;
    if (!row.finished_at || !names.has(row.migration_name))
      throw new Error('Migration history is incomplete or unknown; inspect privately');
    const checksum = createHash('sha256')
      .update(readFileSync(resolve('prisma/migrations', row.migration_name, 'migration.sql')))
      .digest('hex');
    if (checksum !== row.checksum) throw new Error('Applied migration checksum mismatch');
    applied.push(row.migration_name);
  }
  return applied;
}

export function stageMigrationHistory(
  destination: string,
  through: string,
  applied: readonly string[],
  omitPending: readonly string[] = [],
): void {
  mkdirSync(destination, { recursive: true });
  cpSync(
    resolve('prisma/migrations/migration_lock.toml'),
    join(destination, 'migration_lock.toml'),
  );
  for (const name of migrationNames()) {
    if (applied.includes(name) || (name <= through && !omitPending.includes(name)))
      cpSync(resolve('prisma/migrations', name), join(destination, name), { recursive: true });
  }
}
