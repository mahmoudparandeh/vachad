import { Routes } from '@angular/router';
import { authGuard } from './core/guard/auth.guard';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./feature/auth/auth.routes'),
  },
  {
    path: 'configuration',
    loadChildren: () => import('./feature/configuration/configuration.routes'),
  },
  {
    path: 'user',
    loadChildren: () => import('./feature/user/user.routes'),
  },
  {
    path: '',
    pathMatch: 'full',
    canActivate: [authGuard],
    loadChildren: () => import('./feature/dashboard/dashboard.routes'),
  },
  {
    path: '**',
    redirectTo: '',
    pathMatch: 'full',
  },
];
