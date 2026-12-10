import type { Routes } from '@angular/router';
import { authEntry, roleSelection } from '../../../core/auth/guards';
export const authRoutes: Routes = [
  { path: 'login', canActivate: [authEntry], loadComponent: () => import('../pages/auth-page/auth-page').then((m) => m.AuthPage) },
  { path: 'roles', canActivate: [roleSelection], loadComponent: () => import('../pages/role-page/role-page').then((m) => m.RolePage) },
  { path: '', pathMatch: 'full', redirectTo: 'login' },
];
