import { HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, of, switchMap } from 'rxjs';
import type { PersonnelResponseDto, PersonnelInputDto, UpdatePersonnelDto } from '../../../core/api/generated-contracts';
import { PersonnelApiService } from '../../../core/service/personnel-api.service';
import { SessionService } from '../../../core/service/session.service';
import { PersonnelDto, PersonnelFormValue } from '../model/personnel.model';
import { identityChanges, identityInput, originalPagination, originalPerson, originalReviewStatus, reviewStatus, uuid } from './original-person-adapter';

@Service()
export class PersonnelService {
  private readonly api = inject(PersonnelApiService);
  private readonly session = inject(SessionService);
  private view(item: PersonnelResponseDto): PersonnelDto {
    return { ...originalPerson(item.person), id: item.id, companyId: item.companyId, personnelCode: item.personnelCode, cityId: item.cityId, unitId: item.unitId, positionId: item.positionId, fieldId: item.fieldId, status: originalReviewStatus(item.status), orgStatus: originalReviewStatus(item.organizationalStatus), company: item.company, city: item.city, unit: item.unit, position: item.position, avatar: null, relativesCount: 0, createdAt: item.createdAt, updatedAt: item.updatedAt };
  }
  list(params: HttpParams) {
    return this.api.list({ page: Number(params.get('page') ?? 1), limit: Number(params.get('limit') ?? 20), search: params.get('search') || undefined, personnelCode: params.get('personnelCode') || undefined, status: params.has('status') ? reviewStatus(Number(params.get('status'))) : undefined }).pipe(map(result => ({ data: result.items.map(item => this.view(item)), meta: originalPagination(result.meta) })));
  }
  get(id: string | number) { return this.api.get(uuid(id)).pipe(map(item => this.view(item))); }
  delete(id: string | number) { return this.api.delete(uuid(id)); }
  private profile(value: PersonnelFormValue): PersonnelInputDto {
    return { companyId: uuid(value.companyId), personnelCode: value.personnelCode, cityId: value.cityId === null ? null : uuid(value.cityId), unitId: value.unitId === null ? null : uuid(value.unitId), positionId: value.positionId === null ? null : uuid(value.positionId), ...(value.fieldId !== undefined ? { fieldId: value.fieldId === null ? null : uuid(value.fieldId) } : {}), status: reviewStatus(value.status), organizationalStatus: reviewStatus(value.orgStatus) };
  }
  create(value: PersonnelFormValue) { return this.api.create({ person: identityInput(value), personnel: this.profile(value) }).pipe(map(item => ({ data: this.view(item) }))); }
  update(id: string | number, value: PersonnelFormValue) {
    return this.api.get(uuid(id)).pipe(switchMap(original => {
      const input = this.profile(value);
      const personnel: UpdatePersonnelDto = {};
      for (const key of ['companyId', 'personnelCode', 'cityId', 'unitId', 'positionId', 'fieldId', 'status', 'organizationalStatus'] as const) if (input[key] !== undefined && input[key] !== original[key]) Object.assign(personnel, { [key]: input[key] });
      const person = identityChanges(value, original.person, this.session.hasPermission('persons.update'));
      return person || Object.keys(personnel).length ? this.api.update(original.id, { ...(person ? { person } : {}), ...(Object.keys(personnel).length ? { personnel } : {}) }).pipe(map(item => ({ data: this.view(item) }))) : of({ data: this.view(original) });
    }));
  }
}
