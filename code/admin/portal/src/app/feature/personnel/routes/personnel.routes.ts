import type { Routes } from '@angular/router';
import { RESOURCE, EntityApi } from '../../../core/domain/entity-api';
import { EntityStore } from '../../../core/domain/entity-store';
import { resources } from '../../../core/domain/catalog';
import {PersonnelStore} from '../store/personnel.store';
const resource = resources.find((item) => item.key === 'personnel')!;
export const personnelRoutes: Routes = [
  {
    path: '',
    providers: [{ provide: RESOURCE, useValue: resource }, EntityApi,PersonnelStore,{provide:EntityStore,useExisting:PersonnelStore}],
    loadComponent: () =>
      import('../../../pattern/entity-workbench/entity-workbench').then((m) => m.EntityWorkbench),
  },
];
