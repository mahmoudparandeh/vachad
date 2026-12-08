import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { ApiClient } from './api-client';
import { HttpTransport } from './http-transport';
import { environment } from '../../../environments/environment';

describe('generated API client', () => {
  it('enforces operation-specific generated types at compile time', () => {
    const signatures = (client: ApiClient) => {
      // @ts-expect-error OpenAPI path parameter is required.
      client.request('GET /users/{id}');
      // @ts-expect-error OpenAPI status is Boolean, not a UI numeric status.
      client.request('GET /cities', { query: { status: 2 } });
      // @ts-expect-error The file operation requires a generated binary field.
      client.request('POST /files', { body: { visibility: 'PUBLIC' } });
      // @ts-expect-error Arbitrary fields do not belong to the generated body.
      client.request('PATCH /roles/{id}', { params: { id: 'fixture' }, body: { invented: true } });
      // @ts-expect-error No endpoint may be invented by a feature.
      client.request('GET /invented');
    };
    expect(signatures).toBeTypeOf('function');
  });
  it('serializes a generated multipart body while preserving the file and optional enum', () => {
    const file = new File(['fixture'], 'fixture.txt', { type: 'text/plain' });
    const endpoint = { method: 'POST', path: '/files', responseType: 'json', bodyEncoding: 'multipart' } as const;
    TestBed.inject(HttpTransport).events(endpoint, { body: { file, visibility: 'PRIVATE' } }).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/files`);
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).get('file')).toBe(file);
    expect((request.request.body as FormData).get('visibility')).toBe('PRIVATE');
    request.flush({});
  });
  it('serializes path parameters and preserves false query values', () => {
    const client = TestBed.inject(ApiClient);
    client.request('GET /cities', { query: { status: false } }).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(request => request.url === `${environment.apiUrl}/cities`);
    expect(request.request.params.get('status')).toBe('false');
    request.flush({});
    client.request('GET /files/public/{filename}', { params: { filename: 'sample file.png' } }).subscribe();
    const binary = TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/files/public/sample%20file.png`);
    expect(binary.request.responseType).toBe('blob');
    binary.flush(new Blob(['image']));
  });

  it('sends multipart data through the generated file operation', () => {
    const file = new File(['fixture'], 'fixture.txt');
    TestBed.inject(ApiClient).requestEvents('POST /files', { body: { file } }).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/files`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect((request.request.body as FormData).get('file')).toBe(file);
    expect(request.request.reportProgress).toBe(true);
    request.flush({});
  });
  it('retains binary response mode when requesting generated download events', () => {
    TestBed.inject(ApiClient).requestEvents('GET /files/private/{id}', { params: { id: 'fixture-file' } }).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/files/private/fixture-file`);
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['fixture']));
  });
});
