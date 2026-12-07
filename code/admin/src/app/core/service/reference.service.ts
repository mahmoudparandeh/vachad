import { inject, Service } from '@angular/core';
import { map } from 'rxjs';
import { ApiClient } from '../api/api-client';
import type { ApiOperations, CreateReferenceDto, UpdateReferenceDto } from '../api/generated-contracts';

export type ReferenceKind = 'cities' | 'units' | 'positions' | 'fields';
export type ReferenceQuery = ApiOperations['GET /cities']['query'];
export type ReferenceAllQuery = ApiOperations['GET /cities/all']['query'];

const operations = {
  cities: { list: 'GET /cities', all: 'GET /cities/all', get: 'GET /cities/{id}', create: 'POST /cities', update: 'PATCH /cities/{id}', delete: 'DELETE /cities/{id}' },
  units: { list: 'GET /units', all: 'GET /units/all', get: 'GET /units/{id}', create: 'POST /units', update: 'PATCH /units/{id}', delete: 'DELETE /units/{id}' },
  positions: { list: 'GET /positions', all: 'GET /positions/all', get: 'GET /positions/{id}', create: 'POST /positions', update: 'PATCH /positions/{id}', delete: 'DELETE /positions/{id}' },
  fields: { list: 'GET /fields', all: 'GET /fields/all', get: 'GET /fields/{id}', create: 'POST /fields', update: 'PATCH /fields/{id}', delete: 'DELETE /fields/{id}' },
} as const;

/** Shared transport for the backend's four independent reference collections. */
@Service()
export class ReferenceService {
  private readonly api = inject(ApiClient);

  list(kind: ReferenceKind, query: ReferenceQuery = {}) {
    return this.api.request(operations[kind].list, { query }).pipe(map((response) => response.data));
  }

  all(kind: ReferenceKind, query: ReferenceAllQuery = {}) {
    return this.api.request(operations[kind].all, { query }).pipe(map((response) => response.data.items));
  }

  get(kind: ReferenceKind, id: string) {
    return this.api.request(operations[kind].get, { params: { id } }).pipe(map((response) => response.data));
  }

  create(kind: ReferenceKind, body: CreateReferenceDto) {
    return this.api.request(operations[kind].create, { body }).pipe(map((response) => response.data));
  }

  update(kind: ReferenceKind, id: string, body: UpdateReferenceDto) {
    return this.api.request(operations[kind].update, { params: { id }, body }).pipe(map((response) => response.data));
  }

  delete(kind: ReferenceKind, id: string) {
    return this.api.request(operations[kind].delete, { params: { id } });
  }
}
