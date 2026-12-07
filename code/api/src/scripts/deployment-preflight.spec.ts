import { assertAutomaticDeploymentReady } from './deployment-preflight';
import { migrationNames } from './migration-history';
import { CONTRACT_MIGRATION } from './identity-deployment';
import { ROLE_CONTRACT } from './multi-role-deployment';
import { ROLE_STATUS_MIGRATION } from './role-status-deployment';

describe('automatic container deployment preservation gates', () => {
  it.each([{ applied: [] }, { applied: [CONTRACT_MIGRATION] }, { applied: [ROLE_CONTRACT] }])(
    'refuses an incomplete contract history before invoking Prisma (%#)',
    ({ applied }) => {
      expect(() => assertAutomaticDeploymentReady(applied)).toThrow('cutovers');
    },
  );
  it('permits only the additive status migration after completed cutovers', () => {
    expect(() =>
      assertAutomaticDeploymentReady(
        migrationNames().filter((name) => name !== ROLE_STATUS_MIGRATION),
      ),
    ).not.toThrow();
  });
  it('permits an already up-to-date history without replaying migrations', () => {
    expect(() => assertAutomaticDeploymentReady(migrationNames())).not.toThrow();
  });
  it('refuses an unreviewed future migration', () => {
    expect(() =>
      assertAutomaticDeploymentReady(migrationNames(), [
        ...migrationNames(),
        '20990101000000_future',
      ]),
    ).toThrow('Unreviewed');
  });
});
