// این فایل از OpenAPI تولید می‌شود؛ تغییر مستقیم ندهید.
// SHA256: 78eef4c0a2495ef41849161a5b7d207439c33aadbd2a767acd6251e6e116afcf
import { HttpContext } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { API_ENDPOINTS, ApiOperations } from './generated-contracts';
import { HttpTransport } from './http-transport';

type Operation = keyof ApiOperations;
type RequiredKeys<T> = { [P in keyof T]-?: {} extends Pick<T, P> ? never : P }[keyof T];
type DefaultBody<K extends Operation> = [ApiOperations[K]['body']] extends [never] ? { body?: never } : { body: ApiOperations[K]['body']; encoding?: never };
type Body<K extends Operation> = [ApiOperations[K]['multipart']] extends [never] ? DefaultBody<K> : DefaultBody<K> | { body: ApiOperations[K]['multipart']; encoding: 'multipart' };
type Parameters<K extends Operation> = keyof ApiOperations[K]['params'] extends never ? { params?: never } : { params: ApiOperations[K]['params'] };
type Query<K extends Operation> = RequiredKeys<ApiOperations[K]['query']> extends never ? { query?: ApiOperations[K]['query'] } : { query: ApiOperations[K]['query'] };
export type ApiRequestOptions<K extends Operation> = Body<K> & Parameters<K> & Query<K> & { context?: HttpContext };
type Arguments<K extends Operation> = RequiredKeys<ApiRequestOptions<K>> extends never ? [options?: ApiRequestOptions<K>] : [options: ApiRequestOptions<K>];

@Service()
export class ApiClient {
  private readonly transport = inject(HttpTransport);
  request<K extends Operation>(operation: K, ...args: Arguments<K>) {
    return this.transport.request<ApiOperations[K]['response']>(API_ENDPOINTS[operation], args[0]);
  }
  requestEvents<K extends Operation>(operation: K, ...args: Arguments<K>) {
    return this.transport.events<ApiOperations[K]['response']>(API_ENDPOINTS[operation], args[0]);
  }
}
