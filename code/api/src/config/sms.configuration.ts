export interface SmsConfig {
  enabled: boolean;
  primaryProvider: string;
  providerOrder: string[];
  failoverEnabled: boolean;
  maxRetriesPerProvider: number;
  requestTimeout: number;
  totalTimeout: number;
  concurrency: number;
  contentHashKey: string;
  kavenegar: { enabled: boolean; apiKey: string; sender: string };
  melipayamak: { enabled: boolean; username: string; password: string; sender: string };
}

/** Strict, value-free validation: never include a supplied value in an error. */
export function smsConfiguration(env: Record<string, unknown>): SmsConfig {
  const fail = (name: string): never => { throw new Error(`Environment validation failed -> ${name}`); };
  const text = (name: string, fallback = ''): string => {
    const value = env[name];
    if (value === undefined) return fallback;
    return typeof value === 'string' ? value.trim() : fail(name);
  };
  const flag = (name: string, fallback = false): boolean => {
    const value = text(name, String(fallback));
    if (!['true', 'false'].includes(value)) return fail(name);
    return value === 'true';
  };
  const integer = (name: string, fallback: number, min: number, max: number): number => {
    const value = text(name, String(fallback));
    const parsed = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(parsed) || parsed < min || parsed > max) return fail(name);
    return parsed;
  };
  const result: SmsConfig = {
    enabled: flag('SMS_ENABLED'),
    primaryProvider: text('SMS_PRIMARY_PROVIDER', 'kavenegar'),
    providerOrder: text('SMS_PROVIDER_ORDER', 'kavenegar,melipayamak').split(',').map((value) => value.trim()),
    failoverEnabled: flag('SMS_FAILOVER_ENABLED'),
    maxRetriesPerProvider: integer('SMS_MAX_RETRIES_PER_PROVIDER', 0, 0, 2),
    requestTimeout: integer('SMS_REQUEST_TIMEOUT', 5000, 100, 15000),
    totalTimeout: integer('SMS_TOTAL_TIMEOUT', 30000, 1000, 60000),
    concurrency: integer('SMS_CONCURRENCY', 5, 1, 10),
    contentHashKey: text('SMS_CONTENT_HASH_KEY'),
    kavenegar: { enabled: flag('SMS_KAVENEGAR_ENABLED'), apiKey: text('SMS_KAVENEGAR_API_KEY'), sender: text('SMS_KAVENEGAR_SENDER') },
    melipayamak: { enabled: flag('SMS_MELIPAYAMAK_ENABLED'), username: text('SMS_MELIPAYAMAK_USERNAME'), password: text('SMS_MELIPAYAMAK_PASSWORD'), sender: text('SMS_MELIPAYAMAK_SENDER') },
  };
  if (!/^[a-z][a-z0-9_-]{0,39}$/.test(result.primaryProvider)) fail('SMS_PRIMARY_PROVIDER');
  if (result.providerOrder.length > 4 || new Set(result.providerOrder).size !== result.providerOrder.length || result.providerOrder.some((value) => !/^[a-z][a-z0-9_-]{0,39}$/.test(value))) fail('SMS_PROVIDER_ORDER');
  if (!result.providerOrder.includes(result.primaryProvider)) fail('SMS_PRIMARY_PROVIDER must occur in SMS_PROVIDER_ORDER');
  if (result.enabled && (result.contentHashKey.length < 32 || new Set(result.contentHashKey).size < 10)) fail('SMS_CONTENT_HASH_KEY must be an independent strong key');
  if (result.enabled && (result.contentHashKey === env['JWT_ACCESS_SECRET'] || result.contentHashKey === env['JWT_REFRESH_SECRET'])) fail('SMS_CONTENT_HASH_KEY must differ from JWT keys');
  if (result.enabled && !result.kavenegar.enabled && !result.melipayamak.enabled) fail('At least one SMS provider must be enabled when SMS_ENABLED=true');
  if (result.enabled && result.kavenegar.enabled) {
    if (!/^[a-zA-Z0-9]{16,256}$/.test(result.kavenegar.apiKey)) fail('SMS_KAVENEGAR_API_KEY');
    if (!/^\+?\d{3,32}$/.test(result.kavenegar.sender)) fail('SMS_KAVENEGAR_SENDER');
  }
  if (result.enabled && result.melipayamak.enabled) {
    if (!result.melipayamak.username || result.melipayamak.username.length > 256) fail('SMS_MELIPAYAMAK_USERNAME');
    if (!result.melipayamak.password || result.melipayamak.password.length > 256) fail('SMS_MELIPAYAMAK_PASSWORD');
    if (!/^\+?\d{3,32}$/.test(result.melipayamak.sender)) fail('SMS_MELIPAYAMAK_SENDER');
  }
  return result;
}
