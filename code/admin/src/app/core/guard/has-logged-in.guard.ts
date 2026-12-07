import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { SessionService } from '../service/session.service';

export const hasLoggedInGuard: CanActivateFn = (route, state) => {
  const sessionService = inject(SessionService);
  const router = inject(Router);

  const isAuthenticated = sessionService.isLoggedIn();

  if (sessionService.selection()) return router.createUrlTree(['/auth/select-role']);

  if (isAuthenticated) {
    return router.createUrlTree(['/']);
  } else {
    return true;
  }
};
