import type { MeResponseDto, TokenResponseDto, UserRoleSummaryDto } from '../api/generated-contracts';

export const SESSION_STORAGE_KEY = 'vachad.admin.session.v1';

/** A UI cache, never evidence of server authorization. Proofs/passwords are deliberately absent. */
export interface StoredSession {
  version: 1;
  credentials: TokenResponseDto;
  user: MeResponseDto;
  accessExpiresAt: number;
  refreshExpiresAt: number;
}

type RecordValue = Record<string, unknown>;
const record = (value: unknown): value is RecordValue => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const uuid = (value: unknown): value is string => typeof value === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);
const seconds = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value < Number.MAX_SAFE_INTEGER / 1000;
const keys = (value: RecordValue, allowed: string[]): boolean => Object.keys(value).every((key) => allowed.includes(key));

function role(value: unknown): value is UserRoleSummaryDto {
  return record(value) && uuid(value['id']) && text(value['name']) && text(value['slug']) && keys(value, ['id', 'name', 'slug']);
}

function user(value: unknown): value is MeResponseDto {
  if (!record(value) || !keys(value, ['id', 'personId', 'accountType', 'firstName', 'lastName', 'nationalCode', 'phone', 'status', 'hasPassword', 'activeRole', 'roles', 'sessionId', 'permissions', 'avatar'])) return false;
  const active = value['activeRole'];
  const roles = value['roles'];
  const permissions = value['permissions'];
  const avatar = value['avatar'];
  return uuid(value['id']) && uuid(value['personId']) && uuid(value['sessionId']) && value['accountType'] === 'ADMIN'
    && value['status'] === 'ACTIVE' && typeof value['hasPassword'] === 'boolean'
    && typeof value['firstName'] === 'string' && typeof value['lastName'] === 'string' && text(value['nationalCode'])
    && (value['phone'] === null || text(value['phone'])) && role(active)
    && Array.isArray(roles) && roles.every(role) && new Set(roles.map((item) => item.id)).size === roles.length
    && roles.some((item) => item.id === active.id && item.slug === active.slug && item.name === active.name)
    && Array.isArray(permissions) && permissions.every(text) && new Set(permissions).size === permissions.length
    && (avatar === null || (record(avatar) && keys(avatar, ['id', 'url', 'mimeType', 'size']) && uuid(avatar['id']) && text(avatar['url'])
      && text(avatar['mimeType']) && ((typeof avatar['size'] === 'number' && Number.isFinite(avatar['size']) && avatar['size'] >= 0)
        || (typeof avatar['size'] === 'string' && /^\d+$/.test(avatar['size'])))));
}

/** Decode only to reject malformed/inconsistent caches and schedule expiry; signatures are checked by /me. */
function claims(token: unknown, type: 'access' | 'refresh', context: MeResponseDto, now: number): RecordValue | null {
  if (typeof token !== 'string' || token.length > 16384) return null;
  const parts = token.split('.');
  if (parts.length !== 3 || !parts.every((part) => /^[A-Za-z0-9_-]+$/.test(part)) || parts[2].length !== 43) return null;
  try {
    const decode = (part: string): unknown => JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
    const header = decode(parts[0]);
    const payload = decode(parts[1]);
    if (!record(header) || header['alg'] !== 'HS256' || header['typ'] !== 'JWT' || !record(payload)) return null;
    if (payload['type'] !== type || payload['accountType'] !== 'ADMIN' || payload['sub'] !== context.id
      || payload['personId'] !== context.personId || payload['sid'] !== context.sessionId || payload['activeRoleId'] !== context.activeRole.id
      || !seconds(payload['roleContext']) || !seconds(payload['iat']) || !seconds(payload['exp'])
      || payload['iat'] > now / 1000 + 60 || payload['exp'] <= payload['iat'] || (type === 'refresh' && !uuid(payload['jti']))) return null;
    return payload;
  } catch {
    // Invalid client input is discarded without exposing its contents to logs/error reporters.
    return null;
  }
}

export function createStoredSession(credentials: TokenResponseDto, identity: MeResponseDto, now = Date.now()): StoredSession | null {
  if (!user(identity) || !record(credentials) || !keys(credentials, ['accessToken', 'refreshToken', 'tokenType', 'expiresIn'])
    || credentials.tokenType !== 'Bearer' || !seconds(credentials.expiresIn)) return null;
  const access = claims(credentials.accessToken, 'access', identity, now);
  const refresh = claims(credentials.refreshToken, 'refresh', identity, now);
  if (!access || !refresh || access['roleContext'] !== refresh['roleContext'] || (refresh['exp'] as number) <= now / 1000
    || (access['exp'] as number) - (access['iat'] as number) !== credentials.expiresIn) return null;
  return { version: 1, credentials, user: identity, accessExpiresAt: (access['exp'] as number) * 1000, refreshExpiresAt: (refresh['exp'] as number) * 1000 };
}

export function parseStoredSession(raw: string | null, now = Date.now()): StoredSession | null {
  if (!raw || raw.length > 262144) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!record(value) || !keys(value, ['version', 'credentials', 'user', 'accessExpiresAt', 'refreshExpiresAt']) || value['version'] !== 1
      || !user(value['user']) || !record(value['credentials'])) return null;
    const credentials = value['credentials'];
    if (typeof credentials['accessToken'] !== 'string' || typeof credentials['refreshToken'] !== 'string'
      || credentials['tokenType'] !== 'Bearer' || typeof credentials['expiresIn'] !== 'number') return null;
    const result = createStoredSession({ accessToken: credentials['accessToken'], refreshToken: credentials['refreshToken'], tokenType: 'Bearer', expiresIn: credentials['expiresIn'] }, value['user'], now);
    return result && keys(credentials, ['accessToken', 'refreshToken', 'tokenType', 'expiresIn'])
      && result.accessExpiresAt === value['accessExpiresAt'] && result.refreshExpiresAt === value['refreshExpiresAt'] ? result : null;
  } catch {
    return null;
  }
}
