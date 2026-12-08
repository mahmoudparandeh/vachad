import { inject } from '@angular/core';
import { viewStore } from '../../../core/state/view-store';
import type { PersonnelView, PersonnelRequest } from '../model/personnel.model';
import { PersonnelService } from '../service/personnel';

export const PersonnelStore = viewStore<PersonnelView, PersonnelRequest>(() => {
  const service = inject(PersonnelService);
  return {
    list: query => service.list(query),
    get: id => service.get(id),
  };
}, () => []);
