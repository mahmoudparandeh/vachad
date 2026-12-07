import { HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import { map, of, switchMap, throwError } from 'rxjs';
import type { ReferenceResponseDto, UpdateReferenceDto } from '../../../core/api/generated-contracts';
import { Pagination } from '../../../core/model/pagination';
import { ReferenceKind, ReferenceService } from '../../../core/service/reference.service';

/** View values used by the retained forms; transport DTOs remain generated. */
export interface OriginalReferenceDto extends Omit<ReferenceResponseDto, 'status'> {
  status: number;
  parent: OriginalReferenceDto | null;
}
export interface OriginalReferenceFormValue {
  id?: string;
  name: string;
  status: number;
  parentId: string | null;
  parent: OriginalReferenceDto | null;
}

export function eligibleReferenceParents<T extends { id: string; parentId: string | null; status: number }>(rows: T[], initial?: { id?: string; parentId: string | null }): T[] {
  const blocked = new Set<string>();
  if (initial?.id) blocked.add(initial.id);
  let previous = -1;
  while (previous !== blocked.size) {
    previous = blocked.size;
    for (const row of rows) if (row.parentId && blocked.has(row.parentId)) blocked.add(row.id);
  }
  return rows.filter(row => !blocked.has(row.id) && (row.status === 1 || row.id === initial?.parentId));
}

export abstract class OriginalReferenceAdapter {
  private readonly references = inject(ReferenceService);
  protected abstract readonly kind: ReferenceKind;

  private view(item: ReferenceResponseDto): OriginalReferenceDto {
    return { ...item, status: item.status ? 1 : 2, parent: null };
  }

  list(params: HttpParams) {
    const status = params.get('status');
    return this.references.list(this.kind, {
      page: Number(params.get('page') ?? 1), limit: Number(params.get('limit') ?? 20),
      search: params.get('search') || undefined,
      status: status === '1' ? true : status === '2' ? false : undefined,
      sortBy: params.get('sortBy') === 'name' ? 'name' : 'createdAt',
      sortOrder: params.get('order') === 'acs' ? 'asc' : 'desc',
    }).pipe(switchMap(response => this.all(new HttpParams()).pipe(map(parents => {
      const byId = new Map(parents.map(parent => [parent.id, parent]));
      const result: Pagination<OriginalReferenceDto> = {
        data: response.items.map(item => ({ ...this.view(item), parent: item.parentId ? byId.get(item.parentId) ?? null : null })),
        meta: { total: response.meta.total, perPage: response.meta.limit, currentPage: response.meta.page, lastPage: response.meta.totalPages, firstPage: 1, firstPageUrl: '', lastPageUrl: '', nextPageUrl: '', previousPageUrl: null },
      };
      return result;
    }))));
  }

  all(params = new HttpParams()) {
    return this.references.all(this.kind, { search: params.get('search') || undefined }).pipe(map(items => {
      const rows = items.map(item => this.view(item));
      const byId = new Map(rows.map(item => [item.id, item]));
      return rows.map(item => ({ ...item, parent: item.parentId ? byId.get(item.parentId) ?? null : null }));
    }));
  }

  get(id: string | number) {
    if (typeof id !== 'string') return throwError(() => new Error('شناسه باید UUID باشد.'));
    return this.references.get(this.kind, id).pipe(switchMap(item => item.parentId
      ? this.references.get(this.kind, item.parentId).pipe(map(parent => ({ ...this.view(item), parent: this.view(parent) })))
      : of(this.view(item))));
  }

  create(body: OriginalReferenceFormValue) {
    return this.references.create(this.kind, { name: body.name, parentId: body.parentId, status: body.status === 1 }).pipe(map(item => this.view(item)));
  }

  update(id: string | number, body: OriginalReferenceFormValue) {
    if (typeof id !== 'string') return throwError(() => new Error('شناسه باید UUID باشد.'));
    return this.get(id).pipe(switchMap(original => {
      const changes: UpdateReferenceDto = {};
      if (body.name !== original.name) changes.name = body.name;
      if (body.parentId !== original.parentId) changes.parentId = body.parentId;
      if (body.status !== original.status) changes.status = body.status === 1;
      return Object.keys(changes).length ? this.references.update(this.kind, id, changes).pipe(map(item => this.view(item))) : of(original);
    }));
  }

  delete(id: string | number) {
    if (typeof id !== 'string') return throwError(() => new Error('شناسه باید UUID باشد.'));
    return this.references.delete(this.kind, id);
  }
}
