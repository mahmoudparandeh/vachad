import type { Routes } from '@angular/router';
export const smsRoutes: Routes = [
  { path: '', loadComponent: () => import('../pages/sms-page/sms-page').then((m) => m.SmsPage) },
];
