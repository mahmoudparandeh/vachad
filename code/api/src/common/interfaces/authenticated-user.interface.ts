import type { UserStatus } from '@/generated/prisma/enums';

/**
 * Identity attached to `request.user` by the JWT strategy.
 * Permissions are intentionally absent: they are resolved from the database on
 * every request by the PermissionsGuard.
 */
export interface AuthenticatedUser {
  id: string;
  roleId: string;
  roleSlug: string;
  status: UserStatus;
  sessionId: string;
}
