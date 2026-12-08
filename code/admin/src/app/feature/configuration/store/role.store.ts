import { inject } from '@angular/core';
import { viewStore } from '../../../core/state/view-store';
import type { RoleView, RoleRequest } from '../model/role.model';
import { RoleService } from '../service/role';

export const RoleStore = viewStore<RoleView, RoleRequest>(() => {
  const service = inject(RoleService);
  return {
    list: query => service.list(query),
    all: () => service.all(),
    get: id => service.get(id),
  };
}, () => []);
