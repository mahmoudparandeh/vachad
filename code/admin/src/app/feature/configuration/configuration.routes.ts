import { Routes } from '@angular/router';
import { authGuard } from '../../core/guard/auth.guard';
import { Configuration } from './page/configuration/configuration';
import { PERSIAN_DATE_PROVIDERS } from '../../core/util/persian-date';

export default [
  {
    path: '',
    canActivate: [authGuard],
    providers: PERSIAN_DATE_PROVIDERS,
    component: Configuration,
    data: { breadcrumb: 'پیکربندی', permissions: ['companies.read', 'cities.read', 'units.read', 'positions.read', 'fields.read', 'roles.read'] },
  },
] as Routes;
