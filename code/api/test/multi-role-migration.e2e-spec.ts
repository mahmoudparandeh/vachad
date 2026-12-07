import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deployIdentity } from '../src/scripts/identity-deployment';
import {
  assertRolePreservation,
  deployRoles,
  ROLE_CONTRACT,
  snapshotRoles,
  verifyRoleBackfill,
} from '../src/scripts/multi-role-deployment';
import { legacyDatabase, legacyGraph } from './fixtures/identity-migration.factory';

describe('Preservation-gated role migration on disposable legacy database', () => {
  it('backfills every original assignment including deleted accounts while preserving all auth rows', async () => {
    const fixture = await legacyDatabase();
    try {
      await legacyGraph(fixture.client);
      await deployIdentity(fixture.connectionString, {
        target: 'isolated',
        evidencePath: fixture.evidencePath,
      });
      const before = await snapshotRoles(fixture.client);
      const options = {
        target: 'isolated' as const,
        evidencePath: fixture.evidencePath + '.roles',
      };
      expect((await deployRoles(fixture.connectionString, options)).phase).toBe(
        'backfill-verified',
      );
      await verifyRoleBackfill(fixture.client, before);
      assertRolePreservation(before, await snapshotRoles(fixture.client));
      const sessions = await fixture.client.query('SELECT active_role_id FROM sessions');
      expect(sessions.rows).toEqual(expect.arrayContaining([{ active_role_id: null }]));
      await expect(
        fixture.client.query(
          readFileSync(
            resolve('prisma/controlled-migrations', ROLE_CONTRACT, 'migration.sql'),
            'utf8',
          ),
        ),
      ).rejects.toThrow('controlled preservation gate');
      await fixture.client.query('ROLLBACK');
      await expect(
        deployRoles(fixture.connectionString, { ...options, contract: true }),
      ).rejects.toThrow('verified application');
      expect(
        (
          await deployRoles(fixture.connectionString, {
            ...options,
            contract: true,
            codeVerified: true,
          })
        ).phase,
      ).toBe('contract-verified');
      assertRolePreservation(before, await snapshotRoles(fixture.client));
      expect(
        (
          await fixture.client.query(
            "SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='role_id'",
          )
        ).rowCount,
      ).toBe(0);
    } finally {
      await fixture.cleanup();
    }
  }, 120000);
});
