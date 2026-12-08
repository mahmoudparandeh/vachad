import { viewQuery } from '../../../core/state/view-query';
import { inject, Service } from '@angular/core';
import { map, Observable, of, switchMap, throwError } from 'rxjs';
import type { CompanyBasicDto, CompanyResponseDto, CreateCompanyDto, UpdateCompanyDto } from '../../../core/api/generated-contracts';
import { CompaniesApiService } from '../../../core/companies/companies-api.service';
import { UsersApiService } from '../../../core/people/users-api.service';
import { CompanyView, CompanyFormValue, CompanyLevelType, CompanyRepresentative } from '../model/company.model';

const level = { TYPE_1: 1, TYPE_2: 2, TYPE_3: 3, TYPE_4: 4 } as const;
const type = { 1: 'TYPE_1', 2: 'TYPE_2', 3: 'TYPE_3', 4: 'TYPE_4' } as const;

@Service()
export class CompanyService {
  private readonly api = inject(CompaniesApiService);
  private readonly users = inject(UsersApiService);

  private view(item: CompanyResponseDto | CompanyBasicDto): CompanyView {
    return {
      id: item.id, name: item.name, type: level[item.type], phoneNumber: item.phone ?? '', status: item.status ? 1 : 2,
      parentId: item.parentId, parent: 'parent' in item && item.parent ? this.view(item.parent) : null,
      members: 'representatives' in item ? item.representatives.map(user => ({ id: user.id, name: user.firstName, lastName: user.lastName, avatar: null })) : [],
      createdAt: item.createdAt, updatedAt: item.updatedAt,
    };
  }

  list(query: object): Observable<Record<CompanyLevelType, CompanyView[]>> { const params = viewQuery(query);
    const status = params.get('status');
    return this.api.typeBased({ search: params.get('search') || undefined, status: status === '1' ? true : status === '2' ? false : undefined }).pipe(map(groups => {
      const parents = params.getAll('parentId') ?? params.getAll('parentId[]') ?? [];
      const representatives = params.getAll('representatives') ?? params.getAll('representatives[]') ?? [];
      const phone = params.get('phoneNumber');
      const rows = (key: CompanyLevelType) => groups[key].map(item => this.view(item)).filter(item => (!phone || item.phoneNumber.includes(phone)) && (!parents.length || parents.includes(String(item.parentId))) && (!representatives.length || item.members.some(member => representatives.includes(String(member.id)))));
      return { 1: rows(1), 2: rows(2), 3: rows(3), 4: rows(4) };
    }));
  }

  get(id: string | number) {
    return typeof id === 'string' ? this.api.get(id).pipe(map(item => this.view(item))) : throwError(() => new Error('شناسهٔ شرکت باید UUID باشد.'));
  }

  representatives(page = 1): Observable<CompanyRepresentative[]> {
    return this.users.list({ page, limit: 100 }).pipe(switchMap(response => {
      const rows = response.items.map(user => ({ id: user.id, name: user.person.firstName, lastName: user.person.lastName, nationalId: user.person.nationalCode, mobileNumber: user.person.phone ?? '', avatar: user.avatar?.url ?? null }));
      return page < response.meta.totalPages ? this.representatives(page + 1).pipe(map(next => [...rows, ...next])) : of(rows);
    }));
  }

  create(body: CompanyFormValue) {
    if (body.members.some(member => typeof member.id !== 'string') || (body.type !== 1 && typeof body.parentId !== 'string')) return throwError(() => new Error('شناسهٔ والد و نماینده باید UUID باشد.'));
    const dto: CreateCompanyDto = { name: body.name, type: type[body.type], phone: body.phoneNumber || null, status: body.status === 1, parentId: body.type === 1 ? null : String(body.parentId), representatives: body.members.map(member => String(member.id)) };
    return this.api.create(dto).pipe(map(item => ({ data: this.view(item) })));
  }

  update(id: string | number, body: CompanyFormValue) {
    if (typeof id !== 'string' || body.members.some(member => typeof member.id !== 'string') || (body.type !== 1 && typeof body.parentId !== 'string')) return throwError(() => new Error('شناسهٔ شرکت، والد و نماینده باید UUID باشد.'));
    return this.get(id).pipe(switchMap(original => {
      const changes: UpdateCompanyDto = {};
      if (body.name !== original.name) changes.name = body.name;
      if (body.type !== original.type) changes.type = type[body.type];
      if (body.phoneNumber !== original.phoneNumber) changes.phone = body.phoneNumber || null;
      if (body.status !== original.status) changes.status = body.status === 1;
      const parentId = body.type === 1 ? null : String(body.parentId);
      if (parentId !== original.parentId) changes.parentId = parentId;
      const representatives = body.members.map(member => String(member.id)).sort();
      if (JSON.stringify(representatives) !== JSON.stringify(original.members.map(member => String(member.id)).sort())) changes.representatives = representatives;
      return Object.keys(changes).length ? this.api.update(id, changes).pipe(map(item => ({ data: this.view(item) }))) : of({ data: original });
    }));
  }

  delete(id: string | number) {
    return typeof id === 'string' ? this.api.delete(id) : throwError(() => new Error('شناسهٔ شرکت باید UUID باشد.'));
  }
}
