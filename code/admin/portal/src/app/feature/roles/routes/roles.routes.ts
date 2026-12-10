import type { Routes } from '@angular/router';
import { RESOURCE, EntityApi } from '../../../core/domain/entity-api';
import { EntityStore } from '../../../core/domain/entity-store';
import { resources } from '../../../core/domain/catalog';
import {RolesStore} from '../store/roles.store';
const resource = resources.find((item) => item.key === 'roles')!;
export const roleRoutes: Routes = [
  {
    path: '',
    providers: [{ provide: RESOURCE, useValue: resource }, EntityApi,RolesStore,{provide:EntityStore,useExisting:RolesStore}],
    loadComponent: () =>
      import('../../../pattern/entity-workbench/entity-workbench').then((m) => m.EntityWorkbench),
  },
];
