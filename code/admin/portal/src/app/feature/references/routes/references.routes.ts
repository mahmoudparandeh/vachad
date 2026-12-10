import type { Routes } from '@angular/router';
import { RESOURCE, EntityApi } from '../../../core/domain/entity-api';
import { EntityStore } from '../../../core/domain/entity-store';
import { resources } from '../../../core/domain/catalog';
import { authorized } from '../../../core/auth/guards';
import {ReferencesStore} from '../store/references.store';
export const referenceRoutes: Routes = resources
  .filter((item) => ['cities', 'units', 'positions', 'fields'].includes(item.key))
  .map((resource) => ({
    path: resource.key,
    canActivate: [authorized],
    data: { permission: resource.permission },
    providers: [{ provide: RESOURCE, useValue: resource }, EntityApi,ReferencesStore,{provide:EntityStore,useExisting:ReferencesStore}],
    loadComponent: () =>
      import('../../../pattern/entity-workbench/entity-workbench').then((m) => m.EntityWorkbench),
  }));
