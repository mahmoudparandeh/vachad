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
import { deployRoleStatus } from '../src/scripts/role-status-deployment';

describe('Preservation-gated role migration on disposable legacy database', () => {
  it('deploys a fresh empty database through both gated contracts and the additive role status', async () => {
    const fixture = await legacyDatabase(true);
    try {
      await deployIdentity(fixture.connectionString, {
        target: 'isolated',
        evidencePath: fixture.evidencePath,
      });
      await deployRoles(fixture.connectionString, {
        target: 'isolated',
        evidencePath: fixture.evidencePath + '.roles',
        contract: true,
        codeVerified: true,
      });
      expect(
        await deployRoleStatus(fixture.connectionString, { target: 'isolated' }),
      ).toMatchObject({ applied: true });
      expect(
        (
          await fixture.client.query(
            'SELECT count(*)::int AS count FROM _prisma_migrations WHERE finished_at IS NOT NULL',
          )
        ).rows,
      ).toEqual([{ count: 15 }]);
      expect((await fixture.client.query('SELECT count(*)::int AS count FROM users')).rows).toEqual(
        [{ count: 0 }],
      );
      expect(
        (await fixture.client.query('SELECT count(*)::int AS count FROM website_users')).rows,
      ).toEqual([{ count: 0 }]);
    } finally {
      await fixture.cleanup();
    }
  }, 120000);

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
          readFileSync(resolve('prisma/migrations', ROLE_CONTRACT, 'migration.sql'), 'utf8'),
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
      const beforeStatus = await snapshotRoles(fixture.client, true);
      expect(
        await deployRoleStatus(fixture.connectionString, { target: 'isolated' }),
      ).toMatchObject({ applied: true, originalRowsPreserved: true });
      assertRolePreservation(beforeStatus, await snapshotRoles(fixture.client, true));
      expect((await fixture.client.query('SELECT status FROM roles')).rows).toEqual([
        { status: true },
      ]);
      expect(
        await deployRoleStatus(fixture.connectionString, { target: 'isolated' }),
      ).toMatchObject({ applied: false });
    } finally {
      await fixture.cleanup();
    }
  }, 120000);
});
