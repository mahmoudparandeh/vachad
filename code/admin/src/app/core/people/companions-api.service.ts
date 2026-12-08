import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { ApiClient } from '../api/api-client';
import type { ApiOperations, CreateUnifiedCompanionDto, UpdateUnifiedCompanionDto } from '../api/generated-contracts';

export type CompanionsQuery = ApiOperations['GET /personnel-companions']['query'];

@Service()
export class CompanionsApiService {
  private readonly api = inject(ApiClient);
  list(query: CompanionsQuery = {}) { return this.api.request('GET /personnel-companions', { query }).pipe(map(response => response.data)); }
  all(query: ApiOperations['GET /personnel-companions/all']['query']) { return this.api.request('GET /personnel-companions/all', { query }).pipe(map(response => response.data)); }
  get(id: string) { return this.api.request('GET /personnel-companions/{id}', { params: { id } }).pipe(map(response => response.data)); }
  create(body: CreateUnifiedCompanionDto) { return this.api.request('POST /personnel-companions', { body }).pipe(map(response => response.data)); }
  update(id: string, body: UpdateUnifiedCompanionDto) { return this.api.request('PATCH /personnel-companions/{id}', { params: { id }, body }).pipe(map(response => response.data)); }
  delete(id: string) { return this.api.request('DELETE /personnel-companions/{id}', { params: { id } }); }
}
