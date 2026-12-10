import type { Routes } from '@angular/router';
import { RESOURCE, EntityApi } from '../../../core/domain/entity-api';
import { EntityStore } from '../../../core/domain/entity-store';
import { resources } from '../../../core/domain/catalog';
import {CompanionsStore} from '../store/companions.store';
const resource = resources.find((item) => item.key === 'personnel-companions')!;
export const companionRoutes: Routes = [
  {
    path: '',
    providers: [{ provide: RESOURCE, useValue: resource }, EntityApi,CompanionsStore,{provide:EntityStore,useExisting:CompanionsStore}],
    loadComponent: () =>
      import('../../../pattern/entity-workbench/entity-workbench').then((m) => m.EntityWorkbench),
  },
];
