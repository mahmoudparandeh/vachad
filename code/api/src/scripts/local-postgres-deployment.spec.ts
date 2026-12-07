import { deployIdentity, validateTarget } from './identity-deployment';
import { deployRoles } from './multi-role-deployment';

function databaseUrl(overrides: { host?: string; port?: string; database?: string } = {}) {
  return `postgresql://migration-test@${overrides.host ?? 'localhost'}:${overrides.port ?? '5432'}/${overrides.database ?? 'vachad'}?schema=public`;
}

const validateApprovedTarget: (
  connectionString: string,
  target: 'isolated' | 'development',
  localPostgres?: boolean,
) => URL = validateTarget;

describe('explicit local PostgreSQL deployment approval', () => {
  it('rejects port 5432 without explicit local approval', () => {
    expect(() => validateTarget(databaseUrl(), 'development')).toThrow('target refused');
  });

  it('accepts the approved local development database on port 5432', () => {
    const target = validateApprovedTarget(databaseUrl(), 'development', true);
    expect(target.port).toBe('5432');
    expect(target.pathname).toBe('/vachad');
  });

  it.each([
    { host: 'remote' },
    { database: 'other' },
    { database: 'vachad_test' },
    { port: '55432' },
  ])('rejects an unapproved database identity (%#)', (overrides) => {
    expect(() => validateApprovedTarget(databaseUrl(overrides), 'development', true)).toThrow(
      'target refused',
    );
  });

  it('keeps isolated migrations off port 5432 even with the local flag', () => {
    expect(() =>
      validateApprovedTarget(databaseUrl({ database: 'vachad_test' }), 'isolated', true),
    ).toThrow('target refused');
  });

  it('preserves the identity issuer-stop gate for the approved local database', async () => {
    const options = {
      target: 'development',
      localPostgres: true,
      evidencePath: 'storage/test/unused-local-identity-evidence.json',
    } as const;
    await expect(deployIdentity(databaseUrl(), options)).rejects.toThrow(
      'Development issuer must be stopped',
    );
  });

  it('preserves the role issuer-stop gate for the approved local database', async () => {
    const options = {
      target: 'development',
      localPostgres: true,
      evidencePath: 'storage/test/unused-local-role-evidence.json',
    } as const;
    await expect(deployRoles(databaseUrl(), options)).rejects.toThrow(
      'Development issuer must be stopped',
    );
  });

  it('requires verified application code before the local role contract', async () => {
    const options = {
      target: 'development',
      localPostgres: true,
      issuerStopped: true,
      contract: true,
      evidencePath: 'storage/test/unused-local-role-evidence.json',
    } as const;
    await expect(deployRoles(databaseUrl(), options)).rejects.toThrow(
      'Contract requires verified application and tests',
    );
  });
});
