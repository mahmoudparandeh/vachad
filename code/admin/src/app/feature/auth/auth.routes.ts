import { Routes } from '@angular/router';
import { hasLoggedInGuard } from '../../core/guard/has-logged-in.guard';
import { roleSelectionGuard } from '../../core/guard/auth.guard';
import { Login } from './page/login/login';
import { ResetPassword } from './page/reset-password/reset-password';

export default [
  {
    path: '',
    children: [
      {
        path: 'login',
        canActivate: [hasLoggedInGuard],
        component: Login,
      },
      {
        path: 'select-role',
        canActivate: [roleSelectionGuard],
        loadComponent: () => import('./page/role-selection/role-selection').then((module) => module.RoleSelection),
      },
      {
        path: 'first-login',
        canActivate: [hasLoggedInGuard],
        component: ResetPassword,
        data: { purpose: 'first-login' },
      },
      {
        path: 'reset-password',
        canActivate: [hasLoggedInGuard],
        component: ResetPassword,
      },
    ],
  },
] as Routes;
