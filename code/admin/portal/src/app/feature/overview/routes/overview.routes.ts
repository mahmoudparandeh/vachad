import type { Routes } from '@angular/router';
export const overviewRoutes: Routes = [
  { path: '', loadComponent: () => import('../pages/overview/overview').then((m) => m.Overview) },
];
