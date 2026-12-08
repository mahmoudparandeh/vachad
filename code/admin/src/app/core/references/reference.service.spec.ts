import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { buildEnvelope, buildReference, buildReferencePage } from '../testing/reference.factory';
import { ReferenceService, type ReferenceKind } from './reference.service';

describe('ReferenceService actual backend contracts', () => {
  let service: ReferenceService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ReferenceService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it.each<ReferenceKind>(['cities', 'units', 'positions', 'fields'])('reads complete %s selectors from /all and unwraps items', (kind) => {
    const item = buildReference();
    const received = vi.fn();
    service.all(kind, { status: true }).subscribe(received);
    const request = http.expectOne(`${environment.apiUrl}/${kind}/all?status=true`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.has('page')).toBe(false);
    request.flush(buildEnvelope({ items: [item] }));
    expect(received).toHaveBeenCalledWith([item]);
  });

  it('preserves false status and actual meta fields on paginated requests', () => {
    const page = buildReferencePage();
    const received = vi.fn();
    service.list('cities', { status: false, page: 1, limit: 20, sortBy: 'name', sortOrder: 'asc' }).subscribe(received);
    const request = http.expectOne((req) => req.url.endsWith('/cities'));
    expect(request.request.params.get('status')).toBe('false');
    expect(request.request.params.get('sortOrder')).toBe('asc');
    request.flush(buildEnvelope(page));
    expect(received).toHaveBeenCalledWith(page);
  });

  it.each<ReferenceKind>(['cities', 'units', 'positions', 'fields'])('loads %s detail by UUID independently', (kind) => {
    const item = buildReference();
    const received = vi.fn();
    service.get(kind, item.id).subscribe(received);
    const request = http.expectOne(`${environment.apiUrl}/${kind}/${item.id}`);
    expect(request.request.method).toBe('GET');
    request.flush(buildEnvelope(item));
    expect(received).toHaveBeenCalledWith(item);
  });

  it('uses PATCH and sends only the requested changes, preserving omitted parent and status', () => {
    const item = buildReference();
    service.update('positions', item.id, { name: 'نام تازه' }).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/positions/${item.id}`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ name: 'نام تازه' });
    request.flush(buildEnvelope(item));
  });

  it('sends explicit null only to clear a parent and boolean status on creation', () => {
    const item = buildReference();
    service.create('fields', { name: item.name, status: false, parentId: null }).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/fields`);
    expect(request.request.body).toEqual({ name: item.name, status: false, parentId: null });
    request.flush(buildEnvelope(item));
  });

  it('propagates in-use conflicts to the existing global error handler', () => {
    const received = vi.fn();
    const item = buildReference();
    service.delete('units', item.id).subscribe({ error: received });
    const request = http.expectOne(`${environment.apiUrl}/units/${item.id}`);
    expect(request.request.method).toBe('DELETE');
    request.flush({}, { status: 409, statusText: 'Conflict' });
    expect(received).toHaveBeenCalledOnce();
  });
});
