import { HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, of, switchMap } from 'rxjs';
import type { CompanionResponseDto, UpdateCompanionDto } from '../../../core/api/generated-contracts';
import { CompanionsApiService } from '../../../core/service/companions-api.service';
import { PersonnelApiService } from '../../../core/service/personnel-api.service';
import { SessionService } from '../../../core/service/session.service';
import { PersonnelStatus, OrganizationStatus } from '../model/personnel.enum';
import { RelatedPersonnelDto, RelatedPersonnelFormValue } from '../model/related-personnel.model';
import { identityChanges, identityInput, originalPagination, originalPerson, uuid } from './original-person-adapter';

const relationships = { child: 'CHILD', father: 'FATHER', mother: 'MOTHER', spouse: 'SPOUSE' } as const;
const relations = { CHILD: 'child', FATHER: 'father', MOTHER: 'mother', SPOUSE: 'spouse' } as const;
@Service()
export class RelatedPersonnelService {
  private readonly api = inject(CompanionsApiService);
  private readonly personnel = inject(PersonnelApiService);
  private readonly session = inject(SessionService);
  private view(item: CompanionResponseDto): RelatedPersonnelDto {
    return { ...originalPerson(item.person), id: item.id, parentId: item.parentId, cityId: item.cityId, city: item.city, relationWithParent: relations[item.relationship], avatar: null, status: null, orgStatus: null, parent: { id: item.parent.id, name: item.parent.personnelCode, lastName: '' }, createdAt: item.createdAt, updatedAt: item.updatedAt };
  }
  list(params: HttpParams) { return this.api.list({ parentId: uuid(params.get('parentId')), page: Number(params.get('page') ?? 1), limit: Number(params.get('limit') ?? 20) }).pipe(map(result => ({ data: result.items.map(item => this.view(item)), meta: originalPagination(result.meta) }))); }
  all(params: HttpParams) { return this.api.all({ parentId: uuid(params.get('parentId')) }).pipe(map(items => items.map(item => this.view(item)))); }
  get(id: string | number) { return this.api.get(uuid(id)).pipe(map(item => this.view(item))); }
  create(value: RelatedPersonnelFormValue & { parentId: string | number }) { return this.api.create({ person: identityInput(value), companion: { parentId: uuid(value.parentId), cityId: value.cityId === null ? null : uuid(value.cityId), relationship: relationships[value.relation] } }).pipe(map(item => this.view(item))); }
  update(id: string | number, value: RelatedPersonnelFormValue & { parentId: string | number }) {
    return this.api.get(uuid(id)).pipe(switchMap(original => {
      const companion: UpdateCompanionDto = {};
      const cityId = value.cityId === null ? null : uuid(value.cityId);
      if (cityId !== original.cityId) companion.cityId = cityId;
      if (relationships[value.relation] !== original.relationship) companion.relationship = relationships[value.relation];
      const person = identityChanges(value, original.person, this.session.hasPermission('persons.update'));
      return person || Object.keys(companion).length ? this.api.update(original.id, { ...(person ? { person } : {}), ...(Object.keys(companion).length ? { companion } : {}) }).pipe(map(item => this.view(item))) : of(this.view(original));
    }));
  }
  delete(id: string | number) { return this.api.delete(uuid(id)); }
}
