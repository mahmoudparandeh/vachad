import type { Routes } from '@angular/router';
import { RESOURCE, EntityApi } from '../../../core/domain/entity-api';
import { EntityStore } from '../../../core/domain/entity-store';
import { resources } from '../../../core/domain/catalog';
import {CompaniesStore} from '../store/companies.store';
const resource = resources.find((item) => item.key === 'companies')!;
export const companyRoutes: Routes = [
  {
    path: '',
    providers: [{ provide: RESOURCE, useValue: resource }, EntityApi,CompaniesStore,{provide:EntityStore,useExisting:CompaniesStore}],
    loadComponent: () =>
      import('../../../pattern/entity-workbench/entity-workbench').then((m) => m.EntityWorkbench),
  },
];
