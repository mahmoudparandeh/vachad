import { inject } from '@angular/core';
import { viewStore } from '../../../core/state/view-store';
import type { CityView, CityRequest } from '../model/city.model';
import { CityService } from '../service/city';

export const CityStore = viewStore<CityView, CityRequest>(() => {
  const service = inject(CityService);
  return {
    list: query => service.list(query),
    all: query => service.all(query),
    get: id => service.get(id),
  };
}, () => []);
