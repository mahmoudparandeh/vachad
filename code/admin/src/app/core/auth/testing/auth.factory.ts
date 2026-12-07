import type { AuthenticatedResponseDto, MeResponseDto, RoleSelectionResponseDto, TokenResponseDto, UserRoleSummaryDto } from '../../api/generated-contracts';
import type { StoredSession } from '../../service/session-storage';

const issuedAt = Math.floor(Date.now() / 1000);
/** Unsigned fixtures only; never a real credential or a server authentication bypass. */
export const buildJwt = (overrides: Record<string, unknown> = {}): string => {
  const encode = (value: unknown) => btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({
    sub: '01900000-0000-4000-8000-000000000002', personId: '01900000-0000-4000-8000-000000000003',
    sid: '01900000-0000-4000-8000-000000000004', activeRoleId: '01900000-0000-4000-8000-000000000001',
    accountType: 'ADMIN', roleContext: issuedAt * 1000, type: 'access', iat: issuedAt, exp: issuedAt + 900,
    jti: '01900000-0000-4000-8000-000000000006', ...overrides,
  })}.${'A'.repeat(43)}`;
};

export const buildRole = (overrides: Partial<UserRoleSummaryDto> = {}): UserRoleSummaryDto => ({
  id: '01900000-0000-4000-8000-000000000001', name: 'نقش آزمایشی', slug: 'test-role', ...overrides,
});
export const buildSelection = (overrides: Partial<RoleSelectionResponseDto> = {}): RoleSelectionResponseDto => ({
  requiresRoleSelection: true, selectionToken: 's'.repeat(43), expiresIn: 300, roles: [buildRole()], ...overrides,
});
export const buildTokens = (overrides: Partial<TokenResponseDto> = {}, role = buildRole()): TokenResponseDto => ({
  accessToken: buildJwt({ activeRoleId: role.id }), refreshToken: buildJwt({ activeRoleId: role.id, type: 'refresh', exp: issuedAt + 86400 }), tokenType: 'Bearer', expiresIn: 900, ...overrides,
});
export const buildMe = (overrides: Partial<MeResponseDto> = {}): MeResponseDto => ({
  id: '01900000-0000-4000-8000-000000000002', personId: '01900000-0000-4000-8000-000000000003',
  accountType: 'ADMIN', firstName: 'کاربر', lastName: 'آزمایشی', nationalCode: '001***5679', phone: null,
  status: 'ACTIVE', hasPassword: true, activeRole: buildRole(), roles: [buildRole()],
  sessionId: '01900000-0000-4000-8000-000000000004', permissions: ['personnel.read'], avatar: null, ...overrides,
});

export const buildAuthenticated = (overrides: Partial<AuthenticatedResponseDto> = {}): AuthenticatedResponseDto => ({
  ...buildTokens({}, overrides.activeRole), authenticated: true, activeRole: buildRole(), permissions: ['personnel.read'],
  user: { id: buildMe().id, personId: buildMe().personId, firstName: 'کاربر', lastName: 'آزمایشی' }, ...overrides,
});

export const buildStoredSession = (overrides: Partial<StoredSession> = {}): StoredSession => ({
  version: 1, credentials: buildTokens(), user: buildMe(), accessExpiresAt: (issuedAt + 900) * 1000,
  refreshExpiresAt: (issuedAt + 86400) * 1000, ...overrides,
});

export const buildExpiredSession = (): StoredSession => buildStoredSession({
  credentials: buildTokens({ accessToken: buildJwt({ iat: issuedAt - 1000, exp: issuedAt - 100 }) }),
  accessExpiresAt: (issuedAt - 100) * 1000,
});

export const buildExpiredRefreshSession = (): StoredSession => buildStoredSession({
  credentials: buildTokens({ refreshToken: buildJwt({ type: 'refresh', iat: issuedAt - 1000, exp: issuedAt - 100 }) }),
  refreshExpiresAt: (issuedAt - 100) * 1000,
});
