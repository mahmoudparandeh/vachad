import { HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable, of, switchMap } from 'rxjs';
import type { ReferenceResponseDto, UpdateReferenceDto } from '../../../core/api/generated-contracts';
import { ReferenceService } from '../../../core/service/reference.service';
import { Pagination } from '../../../core/model/pagination';
import { CityStatus } from '../model/city.enum';
import { CityDto, CityFormValue } from '../model/city.model';

@Service()
export class CityService {
  private readonly references = inject(ReferenceService);

  private city(item: ReferenceResponseDto): CityDto {
    return { id: item.id, name: item.name, parentId: item.parentId, parent: null, status: item.status ? CityStatus.Active : CityStatus.Deactive, createdAt: item.createdAt, updatedAt: item.updatedAt };
  }

  list(params: HttpParams): Observable<Pagination<CityDto>> {
    const status = params.get('status');
    return this.references.list('cities', {
      page: Number(params.get('page') ?? 1), limit: Number(params.get('limit') ?? 20),
      search: params.get('search') || undefined,
      status: status === String(CityStatus.Active) ? true : status === String(CityStatus.Deactive) ? false : undefined,
      sortBy: params.get('sortBy') === 'name' ? 'name' : 'createdAt',
      sortOrder: params.get('order') === 'acs' ? 'asc' : 'desc',
    }).pipe(switchMap(response => this.references.all('cities').pipe(map(parents => {
      const byId = new Map(parents.map(parent => [parent.id, this.city(parent)]));
      return { data: response.items.map(item => ({ ...this.city(item), parent: item.parentId ? byId.get(item.parentId) ?? null : null })), meta: { total: response.meta.total, perPage: response.meta.limit, currentPage: response.meta.page, lastPage: response.meta.totalPages, firstPage: 1, firstPageUrl: '', lastPageUrl: '', nextPageUrl: '', previousPageUrl: null } };
    }))));
  }

  all(params: HttpParams): Observable<CityDto[]> {
    return this.references.all('cities', { search: params.get('search') || undefined }).pipe(map(items => {
      const rows = items.map(item => this.city(item));
      const byId = new Map(rows.map(item => [item.id, item]));
      return rows.map(item => ({ ...item, parent: item.parentId ? byId.get(item.parentId) ?? null : null }));
    }));
  }

  get(id: string): Observable<CityDto> {
    return this.references.get('cities', id).pipe(switchMap(item => item.parentId ? this.references.get('cities', item.parentId).pipe(map(parent => ({ ...this.city(item), parent: this.city(parent) }))) : of(this.city(item))));
  }

  create(body: CityFormValue): Observable<CityDto> {
    return this.references.create('cities', { name: body.name, parentId: body.parentId, status: body.status === CityStatus.Active }).pipe(map(item => this.city(item)));
  }

  update(id: string, body: CityFormValue): Observable<CityDto> {
    return this.get(id).pipe(switchMap(original => {
      const changes: UpdateReferenceDto = {};
      if (body.name !== original.name) changes.name = body.name;
      if (body.parentId !== original.parentId) changes.parentId = body.parentId;
      if (body.status !== original.status) changes.status = body.status === CityStatus.Active;
      return Object.keys(changes).length ? this.references.update('cities', id, changes).pipe(map(item => this.city(item))) : of(original);
    }));
  }

  delete(id: string) {
    return this.references.delete('cities', id);
  }
}
