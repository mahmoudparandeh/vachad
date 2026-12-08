import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { ApiClient } from '../api/api-client';
import type { ApiOperations, CreateUnifiedPersonnelDto, UpdateUnifiedPersonnelDto } from '../api/generated-contracts';

export type PersonnelQuery = ApiOperations['GET /personnel']['query'];

@Service()
export class PersonnelApiService {
  private readonly api = inject(ApiClient);
  list(query: PersonnelQuery = {}) { return this.api.request('GET /personnel', { query }).pipe(map(response => response.data)); }
  all(query: ApiOperations['GET /personnel/all']['query'] = {}) { return this.api.request('GET /personnel/all', { query }).pipe(map(response => response.data)); }
  get(id: string) { return this.api.request('GET /personnel/{id}', { params: { id } }).pipe(map(response => response.data)); }
  create(body: CreateUnifiedPersonnelDto) { return this.api.request('POST /personnel', { body }).pipe(map(response => response.data)); }
  update(id: string, body: UpdateUnifiedPersonnelDto) { return this.api.request('PATCH /personnel/{id}', { params: { id }, body }).pipe(map(response => response.data)); }
  delete(id: string) { return this.api.request('DELETE /personnel/{id}', { params: { id } }); }
}
