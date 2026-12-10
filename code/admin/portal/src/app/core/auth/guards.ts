import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { Session } from './session';

export const signedIn: CanActivateFn = () => {
  const session = inject(Session), router = inject(Router);
  return session.authenticated() || router.parseUrl(session.hasSelection() ? '/auth/roles' : '/auth/login');
};
export const authEntry: CanActivateFn = () => {
  const session = inject(Session), router = inject(Router);
  return session.authenticated() ? router.parseUrl('/overview')
    : session.hasSelection() ? router.parseUrl('/auth/roles') : true;
};
export const roleSelection: CanActivateFn = () => {
  const session = inject(Session), router = inject(Router);
  return session.authenticated() ? router.parseUrl('/overview')
    : session.hasSelection() || router.parseUrl('/auth/login');
};
export const authorized: CanActivateFn = (route) => {
  const required: unknown = route.data['permission'];
  return (
    typeof required !== 'string' ||
    inject(Session).can(required) ||
    inject(Router).parseUrl('/forbidden')
  );
};
