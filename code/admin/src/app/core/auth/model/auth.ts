import type {
  RoleSelectionResponseDto,
  TokenResponseDto,
} from '../../api/generated-contracts';

export type RefreshResponse = TokenResponseDto | RoleSelectionResponseDto;
export type OtpPurpose = 'login' | 'first-login' | 'forgot-password';

export function requiresRoleSelection(value: RefreshResponse): value is RoleSelectionResponseDto {
  return 'requiresRoleSelection' in value && value.requiresRoleSelection === true;
}
