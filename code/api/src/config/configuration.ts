import { APP_VERSION } from '@common/constants/app.constants';
import { smsConfiguration, type SmsConfig } from './sms.configuration';

export interface AppConfig {
  nodeEnv: 'development' | 'test' | 'production';
  name: string;
  port: number;
  url: string;
  apiPrefix: string;
  corsOrigins: string[];
  version: string;
}

export interface SwaggerConfig {
  enabled: boolean;
  path: string;
}

export interface DatabaseConfig {
  url: string;
}

export interface JwtConfig {
  accessSecret: string;
  accessExpiresIn: string;
  refreshSecret: string;
  refreshExpiresIn: string;
  passwordHashRounds: number;
  passwordMinLength: number;
}

export interface OtpConfig {
  provider: string;
  length: number;
  expiresIn: number;
  resendCooldown: number;
  maxAttempts: number;
  fixedCode: string;
  smsProviderUrl: string;
  smsApiKey: string;
  smsSender: string;
}

export interface AuthConfig {
  legacyCutoff: string | null;
  challengeTtl: number;
  throttleTtl: number;
  ipThrottleLimit: number;
  identifierThrottleLimit: number;
  trustProxy: boolean;
}

export interface UploadConfig {
  storageDriver: string;
  publicPath: string;
  privatePath: string;
  publicBaseUrl: string;
  maxFileSize: number;
  allowedMimeTypes: string[];
  allowedExtensions: string[];
}

export interface ThrottleConfig {
  ttl: number;
  limit: number;
}

export interface Configuration {
  app: AppConfig;
  swagger: SwaggerConfig;
  database: DatabaseConfig;
  jwt: JwtConfig;
  otp: OtpConfig;
  auth: AuthConfig;
  upload: UploadConfig;
  throttle: ThrottleConfig;
  sms: SmsConfig;
}

function toInt(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function toBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
}

function toList(value: string | undefined): string[] {
  if (value === undefined || value.trim() === '') {
    return [];
  }
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function nodeEnv(value: string | undefined): AppConfig['nodeEnv'] {
  if (value === 'test' || value === 'production') {
    return value;
  }
  return 'development';
}

/**
 * Namespaced configuration factory. This is the single place that reads
 * process.env; every service must use ConfigService instead.
 */
export default function configuration(): Configuration {
  return {
    sms: smsConfiguration(process.env),
    app: {
      nodeEnv: nodeEnv(process.env.NODE_ENV),
      name: process.env.APP_NAME ?? 'Vachad',
      port: toInt(process.env.APP_PORT, 3000),
      url: process.env.APP_URL ?? 'http://localhost:3000',
      apiPrefix: process.env.API_PREFIX ?? 'api/v1',
      corsOrigins: toList(process.env.CORS_ORIGIN),
      version: APP_VERSION,
    },
    swagger: {
      enabled: toBoolean(process.env.SWAGGER_ENABLED, false),
      path: process.env.SWAGGER_PATH ?? 'swagger',
    },
    database: {
      url: process.env.DATABASE_URL ?? '',
    },
    jwt: {
      accessSecret: process.env.JWT_ACCESS_SECRET ?? '',
      accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
      refreshSecret: process.env.JWT_REFRESH_SECRET ?? '',
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
      passwordHashRounds: toInt(process.env.PASSWORD_HASH_ROUNDS, 12),
      passwordMinLength: toInt(process.env.PASSWORD_MIN_LENGTH, 8),
    },
    otp: {
      provider:
        process.env.OTP_PROVIDER ??
        (nodeEnv(process.env.NODE_ENV) === 'development' ? 'mock' : 'sms'),
      length: toInt(process.env.OTP_LENGTH, 6),
      expiresIn: toInt(process.env.OTP_EXPIRES_IN, 120),
      resendCooldown: toInt(process.env.OTP_RESEND_COOLDOWN, 60),
      maxAttempts: toInt(process.env.OTP_MAX_ATTEMPTS, 5),
      fixedCode: process.env.OTP_FIXED_CODE ?? '',
      smsProviderUrl: process.env.SMS_PROVIDER_URL ?? '',
      smsApiKey: process.env.SMS_API_KEY ?? '',
      smsSender: process.env.SMS_SENDER ?? '',
    },
    auth: {
      legacyCutoff: process.env.AUTH_LEGACY_CUTOFF ?? null,
      challengeTtl: toInt(process.env.AUTH_CHALLENGE_TTL, 600),
      throttleTtl: toInt(process.env.AUTH_THROTTLE_TTL, 60),
      ipThrottleLimit: toInt(process.env.AUTH_IP_THROTTLE_LIMIT, 100),
      identifierThrottleLimit: toInt(process.env.AUTH_IDENTIFIER_THROTTLE_LIMIT, 10),
      trustProxy: toBoolean(process.env.TRUST_PROXY, false),
    },
    upload: {
      storageDriver: process.env.UPLOAD_STORAGE_DRIVER ?? 'local',
      publicPath: process.env.UPLOAD_PUBLIC_PATH ?? './storage/public',
      privatePath: process.env.UPLOAD_PRIVATE_PATH ?? './storage/private',
      publicBaseUrl: process.env.UPLOAD_PUBLIC_BASE_URL ?? '',
      maxFileSize: toInt(process.env.UPLOAD_MAX_FILE_SIZE, 10 * 1024 * 1024),
      allowedMimeTypes: toList(process.env.UPLOAD_ALLOWED_MIME_TYPES),
      allowedExtensions: toList(process.env.UPLOAD_ALLOWED_EXTENSIONS),
    },
    throttle: {
      ttl: toInt(process.env.THROTTLE_TTL, 60),
      limit: toInt(process.env.THROTTLE_LIMIT, 100),
    },
  };
}
