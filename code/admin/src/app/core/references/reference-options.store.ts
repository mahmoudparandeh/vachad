import { inject } from '@angular/core';
import { map, throwError } from 'rxjs';
import type { ReferenceResponseDto } from '../api/generated-contracts';
import { viewStore } from '../state/view-store';
import { ReferenceKind, ReferenceService } from './reference.service';

const options = (kind: ReferenceKind) => viewStore<ReferenceResponseDto, object>(() => {
  const service = inject(ReferenceService);
  return {
    list: () => service.all(kind).pipe(map(data => ({ data }))),
    all: () => service.all(kind),
    get: id => typeof id === 'string' ? service.get(kind, id) : throwError(() => new Error('شناسه باید UUID باشد.')),
  };
}, () => []);
export const CityOptionsStore = options('cities');
export const UnitOptionsStore = options('units');
export const PositionOptionsStore = options('positions');
export const FieldOptionsStore = options('fields');
