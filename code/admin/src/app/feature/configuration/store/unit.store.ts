import { inject } from '@angular/core';
import { viewStore } from '../../../core/state/view-store';
import type { UnitView, UnitRequest } from '../model/unit.model';
import { UnitService } from '../service/unit';

export const UnitStore = viewStore<UnitView, UnitRequest>(() => {
  const service = inject(UnitService);
  return {
    list: query => service.list(query),
    all: query => service.all(query),
    get: id => service.get(id),
  };
}, () => []);
