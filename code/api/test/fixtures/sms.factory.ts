import { randomUUID } from 'node:crypto';

export function smsEnvironmentFactory(overrides: Record<string, unknown> = {}) {
  return {
    NODE_ENV: 'test', APP_PORT: '3000', APP_URL: 'http://localhost:3000',
    API_PREFIX: 'api/v1', DATABASE_URL: 'postgresql://test@localhost:55432/vachad_test',
    CORS_ORIGIN: 'http://localhost:3000', SWAGGER_ENABLED: 'false', SWAGGER_PATH: 'swagger',
    JWT_ACCESS_SECRET: 'sms-test-access-key-only', JWT_REFRESH_SECRET: 'sms-test-refresh-key-only',
    ...overrides,
  };
}

export function smsRequestFactory(overrides: Record<string, unknown> = {}) {
  return { userIds: [randomUUID()], message: 'اطلاع‌رسانی آزمایشی', category: 'SYSTEM_NOTIFICATION', ...overrides };
}

export function smsDeliveryFactory() {
  return { phone: '09123456789', message: 'کد ورود: 123456', timeoutMs: 1000 };
}

export function kavenegarResponseFactory(status = 200) {
  return { return: { status, message: 'متن درگاه نباید ذخیره شود' }, entries: status === 200 ? [{ messageid: 8792343, status: 1 }] : null };
}

export function melipayamakResponseFactory(value = '123456789012345678', retStatus = 1) {
  return { Value: value, RetStatus: retStatus, StrRetStatus: 'متن درگاه نباید ذخیره شود' };
}
