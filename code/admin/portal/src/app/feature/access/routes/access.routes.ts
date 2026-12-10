import type { Routes } from '@angular/router';

export const accessRoutes: Routes = [
  { path: '', loadComponent: () => import('../pages/access-denied/access-denied').then((m) => m.AccessDenied) },
];
