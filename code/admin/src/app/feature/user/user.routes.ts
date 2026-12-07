import { Routes } from '@angular/router';
import { authGuard } from '../../core/guard/auth.guard';
import { UserManagement } from './page/user-management/user-management';
import { PERSIAN_DATE_PROVIDERS } from '../../core/util/persian-date';

export default [
  {
    path: '',
    canActivate: [authGuard],
    providers: PERSIAN_DATE_PROVIDERS,
    component: UserManagement,
    data: { breadcrumb: 'کاربران', permissions: ['users.read', 'personnel.read'] },
  },
] as Routes;
