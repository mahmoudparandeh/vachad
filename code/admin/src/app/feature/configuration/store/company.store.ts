import { inject } from '@angular/core';
import { map } from 'rxjs';
import { viewStore } from '../../../core/state/view-store';
import type { CompanyView, CompanyLevelType, CompanyRequest } from '../model/company.model';
import { CompanyService } from '../service/company';

type Groups = Record<CompanyLevelType, CompanyView[]>;
const without = (rows: Groups, id: string | number): Groups => ({
  1: rows[1].filter(item => item.id !== id), 2: rows[2].filter(item => item.id !== id),
  3: rows[3].filter(item => item.id !== id), 4: rows[4].filter(item => item.id !== id),
});
export const CompanyStore = viewStore<CompanyView, CompanyRequest, Groups>(() => {
  const service = inject(CompanyService);
  return { list: query => service.list(query).pipe(map(data => ({ data }))), get: id => service.get(id) };
}, () => ({ 1: [], 2: [], 3: [], 4: [] }), {
  unfiltered: query => !query.search && !query.phoneNumber && query.status === undefined && !query.parentId?.length && !query.representatives?.length,
  remove: without,
  upsert: (rows, item) => { const next = without(rows, item.id); next[item.type] = [...next[item.type], item]; return next; },
});
