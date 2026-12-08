import { isAbsolute, relative, resolve } from 'node:path';
import { smsConfiguration } from './sms.configuration';

import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';

function primitiveToString(value: unknown): string | undefined {
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return undefined;
}

function toOptionalInt(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  const raw = primitiveToString(value);
  if (raw === undefined) {
    return Number.NaN;
  }
  const parsed = Number(raw);
  // Return NaN (not undefined) for a present-but-invalid value so IsInt fails
  // instead of IsOptional silently skipping the field.
  return Number.isNaN(parsed) ? Number.NaN : parsed;
}

function toRequiredInt(value: unknown): number | undefined {
  return toOptionalInt(value);
}

function toRequiredBoolean(value: unknown): boolean | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }
  if (typeof value === 'boolean') {
    return value;
  }
  const raw = primitiveToString(value);
  if (raw === undefined) {
    return undefined;
  }
  const normalized = raw.trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) {
    return true;
  }
  if (['0', 'false', 'no', 'off'].includes(normalized)) {
    return false;
  }
  return undefined;
}

/**
 * Validated shape of the environment. Only values genuinely required by the
 * Phase 1 foundation are mandatory; JWT, OTP, upload and throttle values stay
 * optional so the service can boot before Phase 2 modules land.
 */
export class EnvironmentVariables {
  @IsOptional()
  @IsString()
  AUTH_LEGACY_CUTOFF?: string;
  @IsIn(['development', 'test', 'production'])
  NODE_ENV!: 'development' | 'test' | 'production';

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  APP_NAME?: string;

  @Transform(({ value }) => toRequiredInt(value))
  @IsInt()
  @Min(1)
  @Max(65535)
  APP_PORT!: number;

  @IsUrl({ require_tld: false, require_protocol: true })
  APP_URL!: string;

  @IsString()
  @Matches(/^[a-zA-Z0-9][a-zA-Z0-9/_-]*$/, {
    message: 'API_PREFIX must contain only letters, numbers, "/", "-" or "_"',
  })
  API_PREFIX!: string;

  @IsString()
  @Matches(/^postgres(ql)?:\/\//, {
    message: 'DATABASE_URL must be a PostgreSQL connection string',
  })
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  CORS_ORIGIN!: string;

  @Transform(({ value }) => toRequiredBoolean(value))
  @IsBoolean()
  SWAGGER_ENABLED!: boolean;

  @IsString()
  @IsNotEmpty()
  SWAGGER_PATH!: string;

  // -------------------------------------------------------------------------
  // Optional in Phase 1
  // -------------------------------------------------------------------------

  @IsOptional()
  @IsString()
  UPLOAD_STORAGE_DRIVER?: string;

  @IsOptional()
  @IsString()
  UPLOAD_PUBLIC_PATH?: string;

  @IsOptional()
  @IsString()
  UPLOAD_PRIVATE_PATH?: string;

  @IsOptional()
  @IsString()
  UPLOAD_PUBLIC_BASE_URL?: string;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  UPLOAD_MAX_FILE_SIZE?: number;

  @IsOptional()
  @IsString()
  UPLOAD_ALLOWED_MIME_TYPES?: string;

  @IsOptional()
  @IsString()
  UPLOAD_ALLOWED_EXTENSIONS?: string;

  @IsOptional()
  @IsString()
  JWT_ACCESS_SECRET?: string;

  @IsOptional()
  @IsString()
  JWT_ACCESS_EXPIRES_IN?: string;

  @IsOptional()
  @IsString()
  JWT_REFRESH_SECRET?: string;

  @IsOptional()
  @IsString()
  JWT_REFRESH_EXPIRES_IN?: string;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(4)
  @Max(15)
  PASSWORD_HASH_ROUNDS?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(8)
  @Max(128)
  PASSWORD_MIN_LENGTH?: number;

  // -------------------------------------------------------------------------
  // Initial administrator (used only by `npm run prisma:seed`)
  // -------------------------------------------------------------------------

  @IsOptional()
  @IsString()
  ADMIN_FIRST_NAME?: string;

  @IsOptional()
  @IsString()
  ADMIN_LAST_NAME?: string;

  @IsOptional()
  @IsString()
  ADMIN_NATIONAL_CODE?: string;

  @IsOptional()
  @IsString()
  ADMIN_PHONE?: string;

  @IsOptional()
  @IsString()
  ADMIN_PASSWORD?: string;

  @IsOptional()
  @IsString()
  OTP_PROVIDER?: string;

  @IsOptional()
  @IsString()
  SMS_PROVIDER_URL?: string;

  @IsOptional()
  @IsString()
  SMS_API_KEY?: string;

  @IsOptional()
  @IsString()
  SMS_SENDER?: string;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(30)
  @Max(900)
  AUTH_CHALLENGE_TTL?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  AUTH_THROTTLE_TTL?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  AUTH_IP_THROTTLE_LIMIT?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  AUTH_IDENTIFIER_THROTTLE_LIMIT?: number;

  @IsOptional()
  @IsIn(['true', 'false'])
  TRUST_PROXY?: string;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(4)
  @Max(8)
  OTP_LENGTH?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  OTP_EXPIRES_IN?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(0)
  OTP_RESEND_COOLDOWN?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  OTP_MAX_ATTEMPTS?: number;

  @IsOptional()
  @IsString()
  OTP_FIXED_CODE?: string;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  THROTTLE_TTL?: number;

  @IsOptional()
  @Transform(({ value }) => toOptionalInt(value))
  @IsInt()
  @Min(1)
  THROTTLE_LIMIT?: number;
}

const INSECURE_SECRET_MARKERS = [
  'change-me',
  'changeme',
  'local-',
  'example',
  'placeholder',
  'secret',
  'password',
  'jwt-secret',
];

function looksInsecure(value: string | undefined): boolean {
  if (!value || value.trim().length < 32 || new Set(value).size < 10) {
    return true;
  }
  const normalized = value.toLowerCase();
  return INSECURE_SECRET_MARKERS.some((marker) => normalized.includes(marker));
}

function appearsNested(candidate: string, container: string): boolean {
  const candidatePath = resolve(candidate);
  const containerPath = resolve(container);
  if (candidatePath === containerPath) {
    return true;
  }
  const relativePath = relative(containerPath, candidatePath);
  return relativePath.length > 0 && !relativePath.startsWith('..') && !isAbsolute(relativePath);
}

/**
 * Production-only guard rails. They run after shape validation so the messages
 * name the variable and the fix rather than echoing values.
 */
function assertSafeProductionConfig(env: EnvironmentVariables): void {
  if (env.NODE_ENV !== 'production') {
    return;
  }

  if (env.OTP_FIXED_CODE && env.OTP_FIXED_CODE.trim().length > 0) {
    throw new Error(
      'Environment validation failed -> OTP_FIXED_CODE must be empty in production so real codes are generated',
    );
  }

  if (env.CORS_ORIGIN.split(',').some((origin) => origin.trim() === '*')) {
    throw new Error(
      'Environment validation failed -> CORS_ORIGIN must not contain "*" in production',
    );
  }

  if (looksInsecure(env.JWT_ACCESS_SECRET)) {
    throw new Error(
      'Environment validation failed -> JWT_ACCESS_SECRET must be a strong (>= 32 chars) non-default value in production',
    );
  }

  if (looksInsecure(env.JWT_REFRESH_SECRET)) {
    throw new Error(
      'Environment validation failed -> JWT_REFRESH_SECRET must be a strong (>= 32 chars) non-default value in production',
    );
  }

  if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
    throw new Error(
      'Environment validation failed -> JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ',
    );
  }
  if ((env.PASSWORD_HASH_ROUNDS ?? 12) < 12)
    throw new Error(
      'Environment validation failed -> PASSWORD_HASH_ROUNDS must be at least 12 in production',
    );

  const publicPath = env.UPLOAD_PUBLIC_PATH ?? './storage/public';
  const privatePath = env.UPLOAD_PRIVATE_PATH ?? './storage/private';

  if (appearsNested(privatePath, publicPath)) {
    throw new Error(
      'Environment validation failed -> UPLOAD_PRIVATE_PATH must not be inside UPLOAD_PUBLIC_PATH',
    );
  }
}

/**
 * Fail-fast validation used by ConfigModule.forRoot({ validate }).
 * Error messages name the offending variable but never echo its value, so
 * secrets cannot leak into logs.
 */
export function validateEnvironment(config: Record<string, unknown>): EnvironmentVariables {
  smsConfiguration(config);
  const instance = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: false,
    exposeDefaultValues: true,
  });

  if (instance.AUTH_LEGACY_CUTOFF !== undefined) {
    const cutoff = Date.parse(instance.AUTH_LEGACY_CUTOFF);
    if (
      !Number.isFinite(cutoff) ||
      new Date(cutoff).toISOString() !== instance.AUTH_LEGACY_CUTOFF ||
      cutoff > Date.now()
    )
      throw new Error(
        'Environment validation failed -> AUTH_LEGACY_CUTOFF must be a fixed past canonical UTC timestamp',
      );
  }

  const errors = validateSync(instance, {
    skipMissingProperties: false,
    whitelist: false,
    forbidUnknownValues: true,
  });

  if (errors.length > 0) {
    const details = errors
      .map((error) => {
        const constraints = error.constraints ? Object.values(error.constraints).join(', ') : '';
        return `${error.property}: ${constraints || 'invalid value'}`;
      })
      .join('; ');
    throw new Error(`Environment validation failed -> ${details}`);
  }

  const provider = instance.OTP_PROVIDER ?? (instance.NODE_ENV === 'development' ? 'mock' : 'sms');
  if (
    !['mock', 'sms'].includes(provider) ||
    (provider === 'mock' && instance.NODE_ENV !== 'development')
  ) {
    throw new Error(
      'Environment validation failed -> OTP_PROVIDER must be sms outside development',
    );
  }
  if (
    instance.OTP_FIXED_CODE &&
    !(
      instance.NODE_ENV === 'development' &&
      provider === 'mock' &&
      instance.OTP_FIXED_CODE === '123456'
    )
  ) {
    throw new Error(
      'Environment validation failed -> OTP_FIXED_CODE is only 123456 in development with mock',
    );
  }
  if (!instance.JWT_ACCESS_SECRET?.trim())
    throw new Error('Environment validation failed -> JWT_ACCESS_SECRET is required');
  if (!instance.JWT_REFRESH_SECRET?.trim())
    throw new Error('Environment validation failed -> JWT_REFRESH_SECRET is required');
  if (instance.JWT_ACCESS_SECRET === instance.JWT_REFRESH_SECRET)
    throw new Error(
      'Environment validation failed -> JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ',
    );
  for (const key of ['JWT_ACCESS_EXPIRES_IN', 'JWT_REFRESH_EXPIRES_IN'] as const) {
    if (instance[key] !== undefined && !/^[1-9]\d{0,5}[smhd]$/.test(instance[key])) {
      throw new Error(`Environment validation failed -> ${key} must have an explicit s/m/h/d unit`);
    }
  }
  if (instance.SMS_PROVIDER_URL && !/^https:\/\//.test(instance.SMS_PROVIDER_URL)) {
    throw new Error('Environment validation failed -> SMS_PROVIDER_URL requires HTTPS');
  }
  if (instance.UPLOAD_STORAGE_DRIVER && instance.UPLOAD_STORAGE_DRIVER !== 'local') {
    throw new Error(
      'Environment validation failed -> UPLOAD_STORAGE_DRIVER currently supports local only',
    );
  }
  const publicPath = instance.UPLOAD_PUBLIC_PATH ?? './storage/public';
  const privatePath = instance.UPLOAD_PRIVATE_PATH ?? './storage/private';
  if (appearsNested(privatePath, publicPath) || appearsNested(publicPath, privatePath)) {
    throw new Error('Environment validation failed -> upload roots must be separate');
  }
  if ((instance.PASSWORD_MIN_LENGTH ?? 8) > 72) {
    throw new Error('Environment validation failed -> PASSWORD_MIN_LENGTH must not exceed 72');
  }
  assertSafeProductionConfig(instance);

  return instance;
}
