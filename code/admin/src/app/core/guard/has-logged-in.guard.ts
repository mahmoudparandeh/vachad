import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { SessionService } from '../service/session.service';

export const hasLoggedInGuard: CanActivateFn = async (route, state) => {
  const sessionService = inject(SessionService);
  const router = inject(Router);
  await sessionService.initialize();

  const isAuthenticated = sessionService.isLoggedIn();

  if (sessionService.selection()) return router.createUrlTree(['/auth/select-role']);

  if (isAuthenticated) {
    return router.createUrlTree(['/']);
  } else {
    return true;
  }
};
