import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../../environments/environment';
import { API_ENDPOINTS, ApiOperations } from './generated-contracts';

type Operation = keyof ApiOperations;
type Options<K extends Operation> = {
  body?: ApiOperations[K]['body'];
  params?: ApiOperations[K]['params'];
  query?: ApiOperations[K]['query'];
  context?: HttpContext;
};

@Service()
export class ApiClient {
  private readonly http = inject(HttpClient);

  request<K extends Operation>(operation: K, options: Options<K> = {}) {
    const endpoint = API_ENDPOINTS[operation];
    let path: string = endpoint.path;
    for (const [name, value] of Object.entries(options.params ?? {})) {
      path = path.replace(`{${name}}`, encodeURIComponent(String(value)));
    }
    if (/\{[^}]+\}/.test(path)) throw new Error('API path parameters are required.');
    let query = new HttpParams();
    for (const [name, value] of Object.entries(options.query ?? {})) {
      if (value !== undefined && value !== null) query = query.set(name, String(value));
    }
    return this.http.request<ApiOperations[K]['response']>(
      endpoint.method,
      `${environment.apiUrl}${path}`,
      { body: options.body, params: query, context: options.context },
    );
  }
}
