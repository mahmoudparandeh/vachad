import { writeFileSync } from 'node:fs';
import {
  deployIdentity,
  identityPhase,
  snapshotIdentity,
  assertPreserved,
  verifyBackfill,
  CONTRACT_MIGRATION,
} from '../src/scripts/identity-deployment';
import { legacyDatabase, legacyGraph, migrationSql } from './fixtures/identity-migration.factory';

describe('controlled identity migrations on disposable databases', () => {
  it('preserves every legacy row, exact timestamps and deletion; resumes with an immutable cutoff', async () => {
    const fixture = await legacyDatabase();
    try {
      const graph = await legacyGraph(fixture.client);
      const before = await snapshotIdentity(fixture.client);
      const options = { target: 'isolated' as const, evidencePath: fixture.evidencePath };
      const evidence = await deployIdentity(fixture.connectionString, options);
      expect(evidence.phase).toBe('contract-verified');
      expect(() => assertPreserved(before, evidence.after)).not.toThrow();
      const copy = await fixture.client.query<{ exact: boolean; deleted: boolean }>(
        "SELECT p.created_at=u.created_at AND p.updated_at=u.updated_at AND p.created_at::text LIKE '%.123456%' AS exact,p.deleted_at IS NOT DISTINCT FROM u.deleted_at AS deleted FROM users u JOIN persons p ON p.id=u.person_id WHERE u.id=$1",
        [graph.deleted],
      );
      expect(copy.rows).toEqual([{ exact: true, deleted: true }]);
      expect((await deployIdentity(fixture.connectionString, options)).cutoff).toBe(
        evidence.cutoff,
      );
      await expect(
        deployIdentity(fixture.connectionString, {
          ...options,
          cutoff: '2026-01-01T00:00:00.000Z',
        }),
      ).rejects.toThrow('immutable');
    } finally {
      await fixture.cleanup();
    }
  }, 120000);

  it('keeps legacy columns when external preservation validation fails and resumes only after repair', async () => {
    const fixture = await legacyDatabase();
    try {
      await legacyGraph(fixture.client);
      const before = await snapshotIdentity(fixture.client);
      const url = new URL(fixture.connectionString);
      writeFileSync(
        fixture.evidencePath,
        JSON.stringify({
          version: 1,
          database: url.pathname.slice(1),
          host: url.hostname,
          port: url.port,
          cutoff: '2026-12-05T00:00:00.000Z',
          phase: 'preflight',
          before,
        }),
      );
      await fixture.client.query("UPDATE files SET filename='tampered.png'");
      await expect(
        deployIdentity(fixture.connectionString, {
          target: 'isolated',
          evidencePath: fixture.evidencePath,
        }),
      ).rejects.toThrow('ROW_PRESERVATION_MISMATCH');
      expect(await identityPhase(fixture.client)).toBe('expanded');
      await verifyBackfill(fixture.client);
      await expect(fixture.client.query(migrationSql(CONTRACT_MIGRATION, true))).rejects.toThrow(
        'controlled preservation gate',
      );
      await fixture.client.query('ROLLBACK');
      expect(await identityPhase(fixture.client)).toBe('expanded');
      await fixture.client.query("UPDATE files SET filename='fixture.png'");
      expect(
        (
          await deployIdentity(fixture.connectionString, {
            target: 'isolated',
            evidencePath: fixture.evidencePath,
          })
        ).phase,
      ).toBe('contract-verified');
    } finally {
      await fixture.cleanup();
    }
  }, 120000);

  it('refuses invalid legacy identities before expanding any table', async () => {
    const fixture = await legacyDatabase();
    try {
      const graph = await legacyGraph(fixture.client);
      await fixture.client.query("UPDATE users SET national_code='0000000000' WHERE id=$1", [
        graph.active,
      ]);
      await expect(
        deployIdentity(fixture.connectionString, {
          target: 'isolated',
          evidencePath: fixture.evidencePath,
        }),
      ).rejects.toThrow('INVALID_NATIONAL_CODE');
      expect(await identityPhase(fixture.client)).toBe('legacy');
    } finally {
      await fixture.cleanup();
    }
  }, 120000);
});
