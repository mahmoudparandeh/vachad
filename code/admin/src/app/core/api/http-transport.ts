import { HttpClient, HttpContext, HttpEvent, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import type { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

interface TransportOptions {
  body?: unknown;
  params?: object;
  query?: object;
  context?: HttpContext;
  encoding?: 'multipart';
}
interface Endpoint { method: string; path: string; responseType: 'json' | 'blob'; bodyEncoding: 'json' | 'multipart' }

/** Infrastructure only. Public operation signatures are generated from OpenAPI. */
@Service()
export class HttpTransport {
  private readonly http = inject(HttpClient);

  private options(endpoint: Endpoint, options: TransportOptions) {
    let path = endpoint.path;
    for (const [name, value] of Object.entries(options.params ?? {})) path = path.replace(`{${name}}`, encodeURIComponent(String(value)));
    if (/\{[^}]+\}/.test(path)) throw new Error('API path parameters are required.');
    let params = new HttpParams();
    for (const [name, value] of Object.entries(options.query ?? {})) {
      if (value === undefined || value === null) continue;
      for (const item of Array.isArray(value) ? value : [value]) params = params.append(name, String(item));
    }
    let body = options.body;
    if (options.encoding === 'multipart' || endpoint.bodyEncoding === 'multipart') {
      const form = new FormData();
      for (const [name, value] of Object.entries(body ?? {})) {
        if (value === undefined || value === null) continue;
        for (const item of Array.isArray(value) ? value : [value]) form.append(name, item instanceof Blob ? item : String(item));
      }
      body = form;
    }
    return { url: `${environment.apiUrl}${path}`, body, params, context: options.context };
  }

  request<T>(endpoint: Endpoint, options: TransportOptions = {}): Observable<T> {
    const { url, ...request } = this.options(endpoint, options);
    if (endpoint.responseType === 'blob') {
      // The generated operation map correlates the runtime response type with T.
      return this.http.request(endpoint.method, url, { ...request, responseType: 'blob' }) as Observable<T>;
    }
    return this.http.request<T>(endpoint.method, url, request);
  }

  events<T>(endpoint: Endpoint, options: TransportOptions = {}): Observable<HttpEvent<T>> {
    const { url, ...request } = this.options(endpoint, options);
    if (endpoint.responseType === 'blob') {
      return this.http.request(endpoint.method, url, { ...request, responseType: 'blob', observe: 'events', reportProgress: true }) as Observable<HttpEvent<T>>;
    }
    return this.http.request<T>(endpoint.method, url, { ...request, observe: 'events', reportProgress: true });
  }
}
