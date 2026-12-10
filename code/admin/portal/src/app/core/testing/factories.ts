import type {
  AuthenticatedResponseDto,
  MeResponseDto,
  RoleSelectionResponseDto,
  TokenResponseDto,
  UserRoleSummaryDto,
  FileResponseDto,
  ChallengeResponseDto,
  OtpRequestResponseDto,
} from '../api/generated';
export function buildRole(overrides: Partial<UserRoleSummaryDto> = {}): UserRoleSummaryDto {
  return {
    id: '01900000-0000-4000-8000-000000000001',
    name: 'مدیر سازمان',
    slug: 'super-admin',
    ...overrides,
  };
}
export function buildTokens(overrides: Partial<TokenResponseDto> = {}): TokenResponseDto {
  return {
    accessToken: 'synthetic-access',
    refreshToken: 'synthetic-refresh',
    tokenType: 'Bearer',
    expiresIn: 900,
    ...overrides,
  };
}
export function buildSelection(
  overrides: Partial<RoleSelectionResponseDto> = {},
): RoleSelectionResponseDto {
  return {
    requiresRoleSelection: true,
    selectionToken: 's'.repeat(43),
    roles: [buildRole()],
    expiresIn: 300,
    ...overrides,
  };
}
export function buildAuthentication(
  overrides: Partial<AuthenticatedResponseDto> = {},
): AuthenticatedResponseDto {
  return {
    ...buildTokens(),
    authenticated: true,
    activeRole: buildRole(),
    permissions: ['companies.read'],
    user: {
      id: '01900000-0000-4000-8000-000000000002',
      personId: '01900000-0000-4000-8000-000000000003',
      firstName: 'کاربر',
      lastName: 'آزمایشی',
    },
    ...overrides,
  };
}
export function buildMe(overrides: Partial<MeResponseDto> = {}): MeResponseDto {
  const auth = buildAuthentication();
  return {
    ...auth.user,
    accountType: 'ADMIN',
    nationalCode: '001****679',
    phone: '0912***4567',
    status: 'ACTIVE',
    hasPassword: true,
    activeRole: auth.activeRole,
    roles: [auth.activeRole],
    sessionId: '01900000-0000-4000-8000-000000000004',
    permissions: auth.permissions,
    avatar: null,
    ...overrides,
  };
}
export function buildEnvelope<T>(data: T) {
  return { success: true, message: 'عملیات انجام شد.', data };
}
export function buildCredentials() {
  return { nationalCode: '0012345679', password: 'Synthetic-test-password', code: '123456' };
}
export function buildChallenge(overrides: Partial<ChallengeResponseDto> = {}): ChallengeResponseDto {
  return { challenge: 'c'.repeat(43), expiresIn: 600, ...overrides };
}
export function buildOtpRequest(overrides: Partial<OtpRequestResponseDto> = {}): OtpRequestResponseDto {
  return { expiresIn: 120, resendAfter: 30, ...overrides };
}
export function buildEntityPage() {
  return {
    rows: [{ id: '01900000-0000-4000-8000-000000000005', data: { name: 'شرکت آزمایشی' } }],
    meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
  };
}
export function buildUploadedFile(overrides: Partial<FileResponseDto> = {}): FileResponseDto {
  return {
    id: '01900000-0000-4000-8000-000000000040',
    originalName: 'avatar.png',
    filename: '01900000-0000-4000-8000-000000000040.png',
    mimeType: 'image/png',
    extension: 'png',
    size: 1200,
    visibility: 'PRIVATE',
    url: '/api/v1/admin/files/private/01900000-0000-4000-8000-000000000040',
    createdAt: '2026-12-08T10:00:00Z',
    ...overrides,
  };
}
