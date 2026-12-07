import type { AuthenticatedResponseDto, MeResponseDto, RoleSelectionResponseDto, TokenResponseDto, UserRoleSummaryDto } from '../../api/generated-contracts';

export const buildRole = (overrides: Partial<UserRoleSummaryDto> = {}): UserRoleSummaryDto => ({
  id: '01900000-0000-4000-8000-000000000001', name: 'نقش آزمایشی', slug: 'test-role', ...overrides,
});
export const buildSelection = (overrides: Partial<RoleSelectionResponseDto> = {}): RoleSelectionResponseDto => ({
  requiresRoleSelection: true, selectionToken: 's'.repeat(43), expiresIn: 300, roles: [buildRole()], ...overrides,
});
export const buildTokens = (overrides: Partial<TokenResponseDto> = {}): TokenResponseDto => ({
  accessToken: 'test-access', refreshToken: 'test-refresh'.repeat(4), tokenType: 'Bearer', expiresIn: 900, ...overrides,
});
export const buildMe = (overrides: Partial<MeResponseDto> = {}): MeResponseDto => ({
  id: '01900000-0000-4000-8000-000000000002', personId: '01900000-0000-4000-8000-000000000003',
  accountType: 'ADMIN', firstName: 'کاربر', lastName: 'آزمایشی', nationalCode: '001***5679', phone: null,
  status: 'ACTIVE', hasPassword: true, activeRole: buildRole(), roles: [buildRole()],
  sessionId: '01900000-0000-4000-8000-000000000004', permissions: ['personnel.read'], avatar: null, ...overrides,
});

export const buildAuthenticated = (overrides: Partial<AuthenticatedResponseDto> = {}): AuthenticatedResponseDto => ({
  ...buildTokens(), authenticated: true, activeRole: buildRole(), permissions: ['personnel.read'],
  user: { id: buildMe().id, personId: buildMe().personId, firstName: 'کاربر', lastName: 'آزمایشی' }, ...overrides,
});
