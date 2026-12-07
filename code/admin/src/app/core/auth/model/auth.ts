import type {
  MeResponseDto,
  RoleSelectionResponseDto,
  TokenResponseDto,
} from '../../api/generated-contracts';

export type AuthUser = MeResponseDto;
export type MeResponse = MeResponseDto;
export type LoginResponse = RoleSelectionResponseDto;
export type OtpResponse = RoleSelectionResponseDto;
export type RefreshResponse = TokenResponseDto | RoleSelectionResponseDto;
export type { IdentifyResponseDto as IdentifyResponse } from '../../api/generated-contracts';
export type PasswordResetResponse = void;
export type OtpPurpose = 'login' | 'first-login' | 'forgot-password';

export function requiresRoleSelection(value: RefreshResponse): value is RoleSelectionResponseDto {
  return 'requiresRoleSelection' in value && value.requiresRoleSelection === true;
}
