import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiExtension } from '@nestjs/swagger';

import type { PermissionSlug } from '@common/constants/rbac.constants';

export const PERMISSIONS_KEY = 'requiredPermissions';
export const AUTHENTICATED_ONLY_KEY = 'authenticatedOnly';

/**
 * Declares the permissions required by a route. The PermissionsGuard grants
 * access only when the user holds every listed active database permission.
 * A route with no metadata is denied by default; use
 * `@AuthenticatedOnly()` for endpoints whose authorization is resource-based.
 */
export const RequirePermissions = (
  ...permissions: PermissionSlug[]
): MethodDecorator & ClassDecorator =>
  applyDecorators(
    SetMetadata(PERMISSIONS_KEY, permissions),
    ApiExtension('x-required-permissions', permissions),
  );

/**
 * Marks a route as requiring a valid token but no fine-grained permission.
 * The handler is then responsible for resource-level authorization.
 */
export const AuthenticatedOnly = (): MethodDecorator & ClassDecorator =>
  SetMetadata(AUTHENTICATED_ONLY_KEY, true);
