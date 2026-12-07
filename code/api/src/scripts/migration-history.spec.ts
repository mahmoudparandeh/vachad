import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stageMigrationHistory } from './migration-history';
import { CONTRACT_MIGRATION } from './identity-deployment';
import { ROLE_BACKFILL, ROLE_CONTRACT } from './multi-role-deployment';
import { ROLE_STATUS_MIGRATION } from './role-status-deployment';

describe('canonical migration history staging', () => {
  let stage: string;
  beforeEach(() => {
    stage = mkdtempSync(join(tmpdir(), 'opencode', 'migration-stage-test-'));
  });
  afterEach(() => {
    rmSync(stage, { recursive: true, force: true });
  });

  it('keeps pending contracts and future role changes out of the identity expansion stage', () => {
    stageMigrationHistory(stage, '20261206020000_personnel_companions', [], [CONTRACT_MIGRATION]);
    expect(readdirSync(stage)).toContain('20261206001000_identity_backfill');
    expect(readdirSync(stage)).not.toContain(CONTRACT_MIGRATION);
    expect(readdirSync(stage)).not.toContain(ROLE_BACKFILL);
    expect(readdirSync(stage)).not.toContain(ROLE_STATUS_MIGRATION);
  });

  it('keeps role contraction and status pending until the backfill preservation gate passes', () => {
    stageMigrationHistory(stage, ROLE_BACKFILL, [CONTRACT_MIGRATION]);
    expect(readdirSync(stage)).toContain(ROLE_BACKFILL);
    expect(readdirSync(stage)).not.toContain(ROLE_CONTRACT);
    expect(readdirSync(stage)).not.toContain(ROLE_STATUS_MIGRATION);
  });

  it('retains already registered later migrations byte-for-byte for history parity', () => {
    stageMigrationHistory(stage, ROLE_BACKFILL, [
      CONTRACT_MIGRATION,
      ROLE_CONTRACT,
      ROLE_STATUS_MIGRATION,
    ]);
    expect(readFileSync(join(stage, ROLE_CONTRACT, 'migration.sql'))).toEqual(
      readFileSync(join('prisma/migrations', ROLE_CONTRACT, 'migration.sql')),
    );
    expect(readdirSync(stage)).toContain(ROLE_STATUS_MIGRATION);
  });
});
