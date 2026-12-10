import { Routes } from '@angular/router';
import { Shell } from './layout/shell';
import { authorized, signedIn } from './core/auth/guards';

export const routes: Routes = [
  {
    path: 'auth',
    loadChildren: () => import('./feature/auth').then((m) => m.authRoutes),
  },
  {
    path: '',
    component: Shell,
    canActivate: [signedIn],
    children: [
      {
        path: 'overview',
        loadChildren: () =>
          import('./feature/overview').then((m) => m.overviewRoutes),
      },
      {
        path: 'personnel',
        canActivate: [authorized],
        data: { permission: 'personnel.read' },
        loadChildren: () =>
          import('./feature/personnel').then((m) => m.personnelRoutes),
      },
      {
        path: 'personnel-companions',
        canActivate: [authorized],
        data: { permission: 'personnel-companions.read' },
        loadChildren: () =>
          import('./feature/companions').then((m) => m.companionRoutes),
      },
      {
        path: 'users',
        canActivate: [authorized],
        data: { permission: 'users.read' },
        loadChildren: () => import('./feature/users').then((m) => m.userRoutes),
      },
      {
        path: 'companies',
        canActivate: [authorized],
        data: { permission: 'companies.read' },
        loadChildren: () =>
          import('./feature/companies').then((m) => m.companyRoutes),
      },
      {
        path: 'roles',
        canActivate: [authorized],
        data: { permission: 'roles.read' },
        loadChildren: () => import('./feature/roles').then((m) => m.roleRoutes),
      },
      {
        path: 'permissions',
        canActivate: [authorized],
        data: { permission: 'permissions.read' },
        loadChildren: () =>
          import('./feature/permissions').then((m) => m.permissionRoutes),
      },
      {
        path: 'files',
        loadChildren: () => import('./feature/files').then((m) => m.fileRoutes),
      },
      {
        path: 'sms',
        canActivate: [authorized],
        data: { permission: 'sms.send' },
        loadChildren: () => import('./feature/sms').then((m) => m.smsRoutes),
      },
      {
        path: 'forbidden',
        loadChildren: () => import('./feature/access').then((m) => m.accessRoutes),
      },
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
      {
        path: '',
        loadChildren: () =>
          import('./feature/references').then((m) => m.referenceRoutes),
      },
    ],
  },
  { path: '**', redirectTo: 'overview' },
];
