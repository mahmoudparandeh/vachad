import { InjectionToken, inject, Service } from '@angular/core';
import { Gateway } from '../api/gateway';
import { isRecord, readPath } from '../api/schema-tools';
import { AppError } from '../api/app-error';
import type { PaginationMetaDto } from '../api/generated';
import type { Resource } from './catalog';

export const RESOURCE = new InjectionToken<Resource>('RESOURCE');
export interface EntityRow {
  id: string;
  data: Record<string, unknown>;
  depth?:number;
}
export function flattenRows(items:readonly unknown[],depth=0):EntityRow[]{
  return items.filter(isRecord).filter(item=>typeof item['id']==='string').flatMap(item=>[{id:String(item['id']),data:item,depth},...flattenRows(Array.isArray(item['children'])?item['children']:[],depth+1)]);
}
export const INITIAL_META: PaginationMetaDto = { page: 1, limit: 20, total: 0, totalPages: 0 };
@Service({ autoProvided: false })
export class EntityApi {
  private readonly gateway = inject(Gateway);
  readonly resource = inject(RESOURCE);
  async list(query: Record<string, unknown>) {
    const response = await this.gateway.dynamic(this.resource.list, { query });
    const data = readPath(response, 'data');
    const items = Array.isArray(data) ? data : readPath(data, 'items');
    if (!Array.isArray(items)) throw new AppError('INVALID_LIST', 500, 'پاسخ فهرست معتبر نیست.');
    const rows = flattenRows(items);
    const meta = readPath(data, 'meta');
    const n = (key: string, fallback: number) => {
      const value = readPath(meta, key);
      return typeof value === 'number' ? value : fallback;
    };
    return {
      rows,
      meta: {
        page: n('page', 1),
        limit: n('limit', rows.length || 20),
        total: n('total', rows.length),
        totalPages: n('totalPages', 1),
      },
    };
  }
  detail(id: string) {
    if (!this.resource.detail) throw new Error('DETAIL_UNAVAILABLE');
    return this.gateway.dynamic(this.resource.detail, { path: { id } });
  }
  save(body: Record<string, unknown>, id?: string) {
    const operation = id ? this.resource.update : this.resource.create;
    if (!operation) throw new Error('SAVE_UNAVAILABLE');
    return this.gateway.dynamic(operation, { body, path: id ? { id } : undefined });
  }
  remove(id: string) {
    if (!this.resource.remove) throw new Error('DELETE_UNAVAILABLE');
    return this.gateway.dynamic(this.resource.remove, { path: { id } });
  }
}
