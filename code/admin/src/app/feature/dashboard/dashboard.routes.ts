import { Routes } from '@angular/router';
import { authGuard } from '../../core/guard/auth.guard';
import { Dashboard } from './page/dashboard/dashboard';

export default [
  {
    path: '',
    component: Dashboard,
    canActivate: [authGuard],
    data: { breadcrumb: 'داشبورد' },
  },
] as Routes;
