import { inject } from '@angular/core';
import { viewStore } from '../../../core/state/view-store';
import type { FieldView, FieldRequest } from '../model/field.model';
import { FieldService } from '../service/field';

export const FieldStore = viewStore<FieldView, FieldRequest>(() => {
  const service = inject(FieldService);
  return {
    list: query => service.list(query),
    all: query => service.all(query),
    get: id => service.get(id),
  };
}, () => []);
