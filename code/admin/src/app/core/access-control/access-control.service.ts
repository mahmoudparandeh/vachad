import { inject, Service } from '@angular/core';
import { map, Observable, of, switchMap } from 'rxjs';
import { ApiClient } from '../api/api-client';
import type { ApiOperations, CreateRoleDto, RoleResponseDto, UpdateRoleDto } from '../api/generated-contracts';

export type RoleQuery = ApiOperations['GET /roles']['query'];

@Service()
export class AccessControlService {
  private readonly api = inject(ApiClient);
  list(query: RoleQuery = {}) { return this.api.request('GET /roles', { query }).pipe(map((response) => response.data)); }
  all(page = 1): Observable<RoleResponseDto[]> {
    return this.list({ page, limit: 100 }).pipe(switchMap(result => page < result.meta.totalPages ? this.all(page + 1).pipe(map(next => [...result.items, ...next])) : of(result.items)));
  }
  get(id: string) { return this.api.request('GET /roles/{id}', { params: { id } }).pipe(map((response) => response.data)); }
  create(body: CreateRoleDto) { return this.api.request('POST /roles', { body }).pipe(map((response) => response.data)); }
  update(id: string, body: UpdateRoleDto) { return this.api.request('PATCH /roles/{id}', { params: { id }, body }).pipe(map((response) => response.data)); }
  delete(id: string) { return this.api.request('DELETE /roles/{id}', { params: { id } }); }
  permissions(search?: string) { return this.api.request('GET /permissions', { query: { search } }).pipe(map((response) => response.data)); }
  replacePermissions(id: string, permissionIds: string[]) {
    return this.api.request('POST /roles/{id}/permissions', { params: { id }, body: { permissionIds } }).pipe(map((response) => response.data));
  }
}
