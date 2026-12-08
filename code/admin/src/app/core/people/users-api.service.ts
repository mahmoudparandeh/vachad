import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { ApiClient } from '../api/api-client';
import type { ApiOperations, ChangeUserStatusDto, CreateUnifiedUserDto, UpdateUnifiedUserDto } from '../api/generated-contracts';

export type UsersQuery = ApiOperations['GET /users']['query'];

@Service()
export class UsersApiService {
  private readonly api = inject(ApiClient);
  list(query: UsersQuery = {}) { return this.api.request('GET /users', { query }).pipe(map(response => response.data)); }
  get(id: string) { return this.api.request('GET /users/{id}', { params: { id } }).pipe(map(response => response.data)); }
  create(body: CreateUnifiedUserDto) { return this.api.request('POST /users', { body }).pipe(map(response => response.data)); }
  update(id: string, body: UpdateUnifiedUserDto) { return this.api.request('PATCH /users/{id}', { params: { id }, body }).pipe(map(response => response.data)); }
  delete(id: string) { return this.api.request('DELETE /users/{id}', { params: { id } }); }
  status(id: string, status: ChangeUserStatusDto['status']) { return this.api.request('PATCH /users/{id}/status', { params: { id }, body: { status } }).pipe(map(response => response.data)); }
  restore(id: string) { return this.api.request('POST /users/{id}/restore', { params: { id } }).pipe(map(response => response.data)); }
}
