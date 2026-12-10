import type { Routes } from '@angular/router';
export const fileRoutes: Routes = [
  { path: '', loadComponent: () => import('../pages/files-page/files-page').then((m) => m.FilesPage) },
];
