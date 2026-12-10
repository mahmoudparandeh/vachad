import { DOCUMENT, inject, Service } from '@angular/core';
import type {
  AuthenticatedResponseDto,
  TokenResponseDto,
  UserRoleSummaryDto,
  RoleSelectionResponseDto,
} from '../api/generated';
import { schemas } from '../api/contract.gen';
import { isRecord, validateSchema } from '../api/schema-tools';
import { AppError } from '../api/app-error';
import { Diagnostics } from '../diagnostics/diagnostics';

export const SESSION_STORAGE_KEY = 'vachad.admin.session.v1';
export const ROLE_SELECTION_STORAGE_KEY = 'vachad.admin.selection.v1';
interface SavedSelection {
  version: 1;
  data: RoleSelectionResponseDto;
  expiresAt: number;
}
// ساختار ذخیره‌سازی رابط است؛ همهٔ داده‌های قرارداد از نوع‌های تولیدشده می‌آیند.
export interface SavedSession {
  version: 1;
  tokens: TokenResponseDto;
  user: AuthenticatedResponseDto['user'];
  activeRole: UserRoleSummaryDto;
  roles: UserRoleSummaryDto[];
  permissions: string[];
  expiresAt: number;
  refreshExpiresAt: number | null;
}

function matches<T>(value: unknown, schema: string): value is T {
  const contract = schemas[schema];
  return !!contract && isRecord(value) && !Object.keys(validateSchema(value, contract)).length;
}
export function tokenExpiry(token: string): number | null {
  if (!token.includes('.')) return null;
  try {
    const encoded = token.split('.')[1]!;
    const payload: unknown = JSON.parse(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')));
    return isRecord(payload) &&
      typeof payload['exp'] === 'number' &&
      Number.isFinite(payload['exp'])
      ? payload['exp'] * 1000
      : 0;
  } catch {
    return 0;
  }
}
export function accessExpiry(tokens: TokenResponseDto): number {
  return Math.min(
    Date.now() + tokens.expiresIn * 1000,
    tokenExpiry(tokens.accessToken) ?? Infinity,
  );
}
function role(value: unknown): value is UserRoleSummaryDto {
  return matches<UserRoleSummaryDto>(value, 'UserRoleSummaryDto');
}
export function parseSavedSession(text: string): SavedSession | null {
  try {
    const value: unknown = JSON.parse(text);
    if (
      !isRecord(value) ||
      value['version'] !== 1 ||
      !matches<TokenResponseDto>(value['tokens'], 'TokenResponseDto') ||
      !matches<AuthenticatedResponseDto['user']>(value['user'], 'AuthenticatedAccountDto') ||
      !role(value['activeRole']) ||
      !Array.isArray(value['roles']) ||
      !value['roles'].every(role) ||
      !Array.isArray(value['permissions']) ||
      !value['permissions'].every((item) => typeof item === 'string') ||
      typeof value['expiresAt'] !== 'number' ||
      !Number.isFinite(value['expiresAt']) ||
      (value['refreshExpiresAt'] !== null &&
        (typeof value['refreshExpiresAt'] !== 'number' ||
          !Number.isFinite(value['refreshExpiresAt'])))
    )
      return null;
    const tokens = value['tokens'],
      activeRole = value['activeRole'];
    if (
      !tokens.accessToken ||
      !tokens.refreshToken ||
      tokens.expiresIn <= 0 ||
      !value['roles'].some((item) => item.id === activeRole.id)
    )
      return null;
    const expiresAt = Math.min(value['expiresAt'], tokenExpiry(tokens.accessToken) ?? Infinity);
    const refreshExpiresAt = tokenExpiry(tokens.refreshToken);
    if (expiresAt <= Date.now() && (!refreshExpiresAt || refreshExpiresAt <= Date.now()))
      return null;
    if (refreshExpiresAt !== null && refreshExpiresAt <= Date.now()) return null;
    return {
      version: 1,
      tokens,
      user: value['user'],
      activeRole: value['activeRole'],
      roles: value['roles'],
      permissions: value['permissions'],
      expiresAt,
      refreshExpiresAt,
    };
  } catch {
    return null;
  }
}

@Service()
export class SessionStorage {
  private readonly document = inject(DOCUMENT);
  private readonly diagnostics = inject(Diagnostics);
  read(): SavedSession | null {
    try {
      const text = this.document.defaultView?.localStorage.getItem(SESSION_STORAGE_KEY);
      if (!text) return null;
      const value = parseSavedSession(text);
      if (!value) this.remove();
      return value;
    } catch {
      this.report();
      return null;
    }
  }
  write(value: SavedSession): void {
    try {
      this.document.defaultView?.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(value));
    } catch {
      this.report();
    }
  }
  readSelection(): SavedSelection | null {
    try {
      const text = this.document.defaultView?.localStorage.getItem(ROLE_SELECTION_STORAGE_KEY);
      if (!text) return null;
      const saved: unknown = JSON.parse(text);
      if (isRecord(saved) && saved['version'] === 1 &&
        matches<RoleSelectionResponseDto>(saved['data'], 'RoleSelectionResponseDto') &&
        saved['data'].roles.length > 0 && saved['data'].expiresIn > 0 && saved['data'].expiresIn <= 300 &&
        typeof saved['expiresAt'] === 'number' && Number.isFinite(saved['expiresAt']) &&
        saved['expiresAt'] > Date.now() && saved['expiresAt'] <= Date.now() + 300_000) {
        return { version: 1, data: saved['data'], expiresAt: saved['expiresAt'] };
      }
    } catch {
      this.report();
    }
    this.removeSelection();
    return null;
  }
  writeSelection(data: RoleSelectionResponseDto, expiresAt: number): void {
    try {
      this.document.defaultView?.localStorage.setItem(ROLE_SELECTION_STORAGE_KEY,
        JSON.stringify({ version: 1, data, expiresAt }));
    } catch {
      this.report();
    }
  }
  removeSelection(): void {
    try {
      this.document.defaultView?.localStorage.removeItem(ROLE_SELECTION_STORAGE_KEY);
    } catch {
      this.report();
    }
  }
  remove(): void {
    try {
      this.document.defaultView?.localStorage.removeItem(SESSION_STORAGE_KEY);
      this.document.defaultView?.localStorage.removeItem(ROLE_SELECTION_STORAGE_KEY);
    } catch {
      this.report();
    }
  }
  private report(): void {
    this.diagnostics.handleError(
      new AppError('AUTH_STORAGE_UNAVAILABLE', 0, 'ذخیرهٔ نشست در این مرورگر در دسترس نیست.'),
    );
  }
}
