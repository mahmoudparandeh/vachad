import { inject } from '@angular/core';
import { map, throwError } from 'rxjs';
import type { CompanyResponseDto } from '../api/generated-contracts';
import { viewStore } from '../state/view-store';
import { CompaniesApiService } from './companies-api.service';

type Groups = Record<1 | 2 | 3 | 4, CompanyResponseDto[]>;
export const CompanyOptionsStore = viewStore<CompanyResponseDto, object, Groups>(() => {
  const service = inject(CompaniesApiService);
  return { list: () => service.typeBased().pipe(map(data => ({ data }))), get: id => typeof id === 'string' ? service.get(id) : throwError(() => new Error('شناسه باید UUID باشد.')) };
}, () => ({ 1: [], 2: [], 3: [], 4: [] }));
