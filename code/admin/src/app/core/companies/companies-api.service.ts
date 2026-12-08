import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { ApiClient } from '../api/api-client';
import type { ApiOperations, CreateCompanyDto, UpdateCompanyDto } from '../api/generated-contracts';

export type CompaniesQuery = ApiOperations['GET /companies']['query'];
export type CompaniesAllQuery = ApiOperations['GET /companies/all']['query'];

@Service()
export class CompaniesApiService {
  private readonly api = inject(ApiClient);
  list(query: CompaniesQuery = {}) { return this.api.request('GET /companies', { query }).pipe(map(response => response.data)); }
  all(query: CompaniesAllQuery = {}) { return this.api.request('GET /companies/all', { query }).pipe(map(response => response.data)); }
  typeBased(query: CompaniesAllQuery = {}) { return this.api.request('GET /companies/type-based', { query }).pipe(map(response => response.data)); }
  get(id: string) { return this.api.request('GET /companies/{id}', { params: { id } }).pipe(map(response => response.data)); }
  create(body: CreateCompanyDto) { return this.api.request('POST /companies', { body }).pipe(map(response => response.data)); }
  update(id: string, body: UpdateCompanyDto) { return this.api.request('PATCH /companies/{id}', { params: { id }, body }).pipe(map(response => response.data)); }
  delete(id: string) { return this.api.request('DELETE /companies/{id}', { params: { id } }); }
}
