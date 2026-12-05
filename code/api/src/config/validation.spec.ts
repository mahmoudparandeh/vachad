import { validateEnvironment } from './validation';
import configuration from './configuration';

const validEnvironment = {
  NODE_ENV: 'test',
  APP_PORT: '3000',
  APP_URL: 'http://localhost:3000',
  API_PREFIX: 'api/v1',
  DATABASE_URL: 'postgresql://postgres@localhost:5432/vachad?schema=public',
  CORS_ORIGIN: 'http://localhost:5173',
  SWAGGER_ENABLED: 'false',
  SWAGGER_PATH: 'swagger',
  JWT_ACCESS_SECRET: 'test-access-signing-value',
  JWT_REFRESH_SECRET: 'test-refresh-signing-value',
};

describe('validateEnvironment', () => {
  it('uses the canonical root Swagger path by default', () => {
    const environment = jest.replaceProperty(process, 'env', { NODE_ENV: 'development' });
    const swaggerPath = configuration().swagger.path;
    environment.restore();
    expect(swaggerPath).toBe('swagger');
  });

  it('returns typed values when the required environment is valid', () => {
    const result = validateEnvironment({ ...validEnvironment });

    expect(result.APP_PORT).toBe(3000);
    expect(result.SWAGGER_ENABLED).toBe(false);
    expect(result.NODE_ENV).toBe('test');
  });

  it('throws when a required variable is missing', () => {
    const { DATABASE_URL: _databaseUrl, ...withoutDatabase } = validEnvironment;

    expect(() => validateEnvironment(withoutDatabase)).toThrow(/DATABASE_URL/);
  });

  it('does not fail when optional Phase 2 variables are absent', () => {
    const result = validateEnvironment({ ...validEnvironment });

    expect(result.JWT_ACCESS_SECRET).toBe(validEnvironment.JWT_ACCESS_SECRET);
    expect(result.OTP_PROVIDER).toBeUndefined();
    expect(result.UPLOAD_STORAGE_DRIVER).toBeUndefined();
    expect(result.THROTTLE_LIMIT).toBeUndefined();
  });

  it('rejects a non-numeric APP_PORT', () => {
    expect(() => validateEnvironment({ ...validEnvironment, APP_PORT: 'not-a-port' })).toThrow(
      /APP_PORT/,
    );
  });

  it('rejects an unrecognised SWAGGER_ENABLED value', () => {
    expect(() =>
      validateEnvironment({ ...validEnvironment, SWAGGER_ENABLED: 'sometimes' }),
    ).toThrow(/SWAGGER_ENABLED/);
  });

  it('rejects a non-PostgreSQL DATABASE_URL', () => {
    expect(() =>
      validateEnvironment({ ...validEnvironment, DATABASE_URL: 'mysql://localhost/db' }),
    ).toThrow(/DATABASE_URL/);
  });

  it('rejects a weak access secret in production', () => {
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'change-me',
        JWT_REFRESH_SECRET: 'b'.repeat(32),
      }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('rejects a wildcard CORS origin in production', () => {
    expect(() =>
      validateEnvironment({
        ...validEnvironment,
        NODE_ENV: 'production',
        CORS_ORIGIN: '*',
        JWT_ACCESS_SECRET: 'a'.repeat(32),
        JWT_REFRESH_SECRET: 'b'.repeat(32),
      }),
    ).toThrow(/CORS_ORIGIN/);
  });

  it.each(['test', 'production'])('rejects the mock OTP provider in %s', (nodeEnv) => {
    expect(() =>
      validateEnvironment({ ...validEnvironment, NODE_ENV: nodeEnv, OTP_PROVIDER: 'mock' }),
    ).toThrow(/OTP_PROVIDER/);
  });

  it('rejects a partially numeric integer', () => {
    expect(() => validateEnvironment({ ...validEnvironment, APP_PORT: '3000junk' })).toThrow(
      /APP_PORT/,
    );
  });
});
