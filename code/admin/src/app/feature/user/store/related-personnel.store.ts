import { inject } from '@angular/core';
import { viewStore } from '../../../core/state/view-store';
import type { CompanionView, RelatedPersonnelRequest } from '../model/related-personnel.model';
import { RelatedPersonnelService } from '../service/related-personnel';

export const RelatedPersonnelStore = viewStore<CompanionView, RelatedPersonnelRequest>(() => {
  const service = inject(RelatedPersonnelService);
  return {
    list: query => service.list(query),
    all: query => service.all(query),
    get: id => service.get(id),
  };
}, () => []);
