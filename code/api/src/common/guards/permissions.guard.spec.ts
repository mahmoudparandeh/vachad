import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';

import {
  AUTHENTICATED_ONLY_KEY,
  PERMISSIONS_KEY,
} from '@common/decorators/require-permissions.decorator';
import { IS_PUBLIC_KEY } from '@common/decorators/public.decorator';
import type { AuthenticatedUser } from '@common/interfaces/authenticated-user.interface';
import { SUPER_ADMIN_ROLE_SLUG } from '@common/constants/rbac.constants';
import { UserStatus } from '@/generated/prisma/enums';
import type { PermissionResolver } from '@modules/rbac/permission-resolver.service';
import { PermissionsGuard } from './permissions.guard';

type Metadata = Record<string, unknown>;

function createContext(user?: AuthenticatedUser): ExecutionContext {
  const handler = (): void => undefined;
  const controller = class TestController {};

  return {
    getHandler: () => handler,
    getClass: () => controller,
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

function createReflector(metadata: Metadata): Reflector {
  return {
    getAllAndOverride: (key: string): unknown => metadata[key],
  } as unknown as Reflector;
}

interface ResolverMock {
  getPermissionSlugs: jest.Mock;
}

function createResolver(granted: string[]): ResolverMock {
  return { getPermissionSlugs: jest.fn().mockResolvedValue(new Set(granted)) };
}

function createGuard(metadata: Metadata, resolver: ResolverMock): PermissionsGuard {
  return new PermissionsGuard(createReflector(metadata), resolver as unknown as PermissionResolver);
}

const user: AuthenticatedUser = {
  accountType: 'ADMIN',
  personId: 'person-1',
  sessionId: 'session-1',
  id: 'user-1',
  roleId: 'role-1',
  roleSlug: 'user',
  status: UserStatus.ACTIVE,
};

describe('PermissionsGuard', () => {
  it('allows public routes without a user', async () => {
    const guard = createGuard({ [IS_PUBLIC_KEY]: true }, createResolver([]));

    await expect(guard.canActivate(createContext(undefined))).resolves.toBe(true);
  });

  it('rejects a protected route when no user is attached', async () => {
    const guard = createGuard({}, createResolver([]));

    const error: unknown = await guard
      .canActivate(createContext(undefined))
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnauthorizedException);
  });

  it('allows @AuthenticatedOnly routes without resolving permissions', async () => {
    const resolver = createResolver([]);
    const guard = createGuard({ [AUTHENTICATED_ONLY_KEY]: true }, resolver);

    await expect(guard.canActivate(createContext(user))).resolves.toBe(true);
    expect(resolver.getPermissionSlugs).not.toHaveBeenCalled();
  });

  it('denies by default when no metadata is present', async () => {
    const guard = createGuard({}, createResolver(['users.read']));

    const error: unknown = await guard
      .canActivate(createContext(user))
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ForbiddenException);
  });

  it('allows when the role holds every required permission', async () => {
    const resolver = createResolver(['users.read', 'files.upload']);
    const guard = createGuard({ [PERMISSIONS_KEY]: ['users.read', 'files.upload'] }, resolver);

    await expect(guard.canActivate(createContext(user))).resolves.toBe(true);
    expect(resolver.getPermissionSlugs).toHaveBeenCalledWith('role-1');
  });

  it('denies when even one required permission is missing', async () => {
    const guard = createGuard(
      { [PERMISSIONS_KEY]: ['users.read', 'users.update'] },
      createResolver(['users.read']),
    );

    const error: unknown = await guard
      .canActivate(createContext(user))
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ForbiddenException);
  });

  it('denies SUPER_ADMIN when the required permission is absent', async () => {
    const resolver = createResolver([]);
    const guard = createGuard({ [PERMISSIONS_KEY]: ['users.delete'] }, resolver);

    await expect(
      guard.canActivate(createContext({ ...user, roleSlug: SUPER_ADMIN_ROLE_SLUG })),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(resolver.getPermissionSlugs).toHaveBeenCalled();
  });
});
