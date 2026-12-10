import type { Routes } from '@angular/router';
import { RESOURCE, EntityApi } from '../../../core/domain/entity-api';
import { EntityStore } from '../../../core/domain/entity-store';
import { resources } from '../../../core/domain/catalog';
import {PermissionsStore} from '../store/permissions.store';
const resource = resources.find((item) => item.key === 'permissions')!;
export const permissionRoutes: Routes = [
  {
    path: '',
    providers: [{ provide: RESOURCE, useValue: resource }, EntityApi,PermissionsStore,{provide:EntityStore,useExisting:PermissionsStore}],
    loadComponent: () =>
      import('../../../pattern/entity-workbench/entity-workbench').then((m) => m.EntityWorkbench),
  },
];
