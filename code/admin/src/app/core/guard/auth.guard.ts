import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../service/session.service';

export const authGuard: CanActivateFn = async (route) => {
  const session = inject(SessionService);
  const router = inject(Router);
  await session.initialize();
  if (!session.isLoggedIn()) return router.createUrlTree([session.selection() ? '/auth/select-role' : '/auth/login']);
  const permissions: unknown = route.data['permissions'];
  if (Array.isArray(permissions) && !permissions.some((value: unknown) => typeof value === 'string' && session.hasPermission(value))) {
    return router.createUrlTree(['/']);
  }
  return true;
};

export const roleSelectionGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  const router = inject(Router);
  await session.initialize();
  return session.selection() ? true : router.createUrlTree([session.isLoggedIn() ? '/' : '/auth/login']);
};
