import { deployIdentity } from '../src/scripts/identity-deployment';
import { deployRoles } from '../src/scripts/multi-role-deployment';
import { config } from 'dotenv';
import { Client } from 'pg';
import type * as FileSystem from 'node:fs';

import globalSetup from './global-setup-e2e';
import { loadTestEnvironment } from './test-environment';

jest.mock('../src/scripts/identity-deployment', () => ({ deployIdentity: jest.fn() }));
jest.mock('../src/scripts/multi-role-deployment', () => ({ deployRoles: jest.fn() }));
jest.mock('../src/scripts/role-status-deployment', () => ({ deployRoleStatus: jest.fn() }));
jest.mock('../src/scripts/sms-deployment', () => ({ deploySms: jest.fn() }));
jest.mock('node:fs', () => ({
  ...jest.requireActual<typeof FileSystem>('node:fs'),
  existsSync: jest.fn().mockReturnValue(false),
}));
jest.mock('dotenv', () => ({ config: jest.fn() }));
jest.mock('pg', () => ({ Client: jest.fn() }));

function environmentFactory(overrides: Record<string, string> = {}) {
  return {
    NODE_ENV: 'test',
    TEST_DATABASE_URL: 'postgresql://test:fixture-only@localhost:55432/vachad_test?schema=public',
    UPLOAD_PUBLIC_PATH: './storage/test/public',
    UPLOAD_PRIVATE_PATH: './storage/test/private',
    ...overrides,
  };
}

function databaseIdentityFactory(database = 'vachad_test') {
  return { rows: [{ database, schema: 'public' }] };
}

describe('E2E database isolation', () => {
  const originalEnvironment = { ...process.env };
  const connect = jest.fn();
  const query = jest.fn();
  const end = jest.fn();

  beforeEach(() => {
    jest
      .mocked(deployRoles)
      .mockResolvedValue({ phase: 'contract-verified' } as Awaited<ReturnType<typeof deployRoles>>);
    jest
      .mocked(deployIdentity)
      .mockResolvedValue({ cutoff: '2026-12-05T00:00:00.000Z' } as Awaited<
        ReturnType<typeof deployIdentity>
      >);
    jest.mocked(config).mockReturnValue({ parsed: environmentFactory() });
    connect.mockResolvedValue(undefined);
    query.mockResolvedValue(databaseIdentityFactory());
    end.mockResolvedValue(undefined);
    jest.mocked(Client).mockImplementation(() => ({ connect, query, end }) as unknown as Client);
  });

  afterEach(() => {
    process.env = { ...originalEnvironment };
    jest.resetAllMocks();
  });

  it('fails before migrations when dedicated test configuration is missing despite an inherited production URL', async () => {
    process.env.DATABASE_URL =
      'postgresql://app:inherited-credential@production.example:5432/vachad';
    jest.mocked(config).mockReturnValue({ parsed: {} });

    await expect(globalSetup()).rejects.toThrow(/TEST_DATABASE_URL/);
    expect(deployIdentity).not.toHaveBeenCalled();
  });

  it.each(['vachad', 'production'])(
    'ignores an inherited %s URL and migrates only the verified test database',
    async (database) => {
      process.env.DATABASE_URL = `postgresql://app:inherited-credential@remote.example:5432/${database}`;
      process.env.SHADOW_DATABASE_URL = process.env.DATABASE_URL;
      process.env.PGHOST = 'remote.example';

      await globalSetup();

      expect(process.env.DATABASE_URL).toBe(environmentFactory().TEST_DATABASE_URL);
      expect(process.env.SHADOW_DATABASE_URL).toBeUndefined();
      expect(process.env.PGHOST).toBeUndefined();
      expect(deployIdentity).toHaveBeenCalledWith(
        environmentFactory().TEST_DATABASE_URL,
        expect.objectContaining({ target: 'isolated' }),
      );
      expect(end).toHaveBeenCalledTimes(1);
    },
  );

  it('fails closed when the dedicated file cannot be read', () => {
    jest
      .mocked(config)
      .mockReturnValue({ error: Object.assign(new Error('unreadable file'), { code: 'ENOENT' }) });
    expect(loadTestEnvironment).toThrow(/TEST_DATABASE_URL/);
    expect(Client).not.toHaveBeenCalled();
  });

  it.each([
    '',
    'invalid-credential-url',
    'postgresql://test:fixture-only@localhost:55432/vachad',
    'postgresql://test:fixture-only@localhost:5432/vachad_test',
    'postgresql://test:fixture-only@remote.example:55432/vachad_test',
    'postgresql://test:fixture-only@localhost:55432/vachad_test?host=remote.example',
    'postgresql://test:fixture-only@localhost:55432/vachad_test?options=-csearch_path=other',
    'mysql://test:fixture-only@localhost:55432/vachad_test',
  ])('rejects an unsafe dedicated URL without exposing its contents (%#)', async (url) => {
    jest.mocked(config).mockReturnValue({ parsed: environmentFactory({ TEST_DATABASE_URL: url }) });
    await expect(globalSetup()).rejects.toThrow(/TEST_DATABASE_URL/);
    expect(Client).not.toHaveBeenCalled();
    expect(deployIdentity).not.toHaveBeenCalled();
  });

  it('accepts a legacy DATABASE_URL only when explicitly present in the dedicated test file', () => {
    const { TEST_DATABASE_URL: dedicated, ...environment } = environmentFactory();
    jest.mocked(config).mockReturnValue({
      parsed: { ...environment, DATABASE_URL: dedicated },
    });
    expect(loadTestEnvironment()).toBe(environmentFactory().TEST_DATABASE_URL);
  });

  it.each([
    { UPLOAD_PUBLIC_PATH: './storage/public' },
    { UPLOAD_PRIVATE_PATH: './storage/private' },
    { UPLOAD_PUBLIC_PATH: './storage/test/../public' },
    { UPLOAD_PRIVATE_PATH: '' },
  ])('refuses unsafe upload storage before migrations or fixtures (%#)', async (paths) => {
    jest.mocked(config).mockReturnValue({ parsed: environmentFactory(paths) });
    await expect(globalSetup()).rejects.toThrow(/upload paths/);
    expect(Client).not.toHaveBeenCalled();
    expect(deployIdentity).not.toHaveBeenCalled();
  });

  it('refuses migrations if the connected server returns a different database identity', async () => {
    query.mockResolvedValue(databaseIdentityFactory('vachad'));
    await expect(globalSetup()).rejects.toThrow(/identity verification failed/);
    expect(deployIdentity).not.toHaveBeenCalled();
    expect(end).toHaveBeenCalledTimes(1);
  });

  it('sanitizes connection failures before any database mutation', async () => {
    connect.mockRejectedValue(new Error('fixture-only database credential'));
    await expect(globalSetup()).rejects.toThrow(
      '[e2e] Dedicated test database identity verification failed; no migrations or fixtures were applied',
    );
    expect(deployIdentity).not.toHaveBeenCalled();
  });

  it('sanitizes migration failures so connection credentials cannot reach test output', async () => {
    jest.mocked(deployIdentity).mockImplementation(() => {
      throw new Error('fixture-only database credential');
    });
    await expect(globalSetup()).rejects.toThrow(
      '[e2e] Test database migration failed; inspect the dedicated database without exposing credentials',
    );
  });
});
