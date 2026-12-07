import { TestBed } from '@angular/core/testing';
import { provideHttpClient, HttpParams } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { buildEnvelope, buildReference, buildReferencePage } from '../../../core/testing/reference.factory';
import { UnitService } from './unit';
import { PostService } from './post';
import { FieldService } from './field';

describe.each([
  { kind: 'units', service: () => TestBed.inject(UnitService) },
  { kind: 'positions', service: () => TestBed.inject(PostService) },
  { kind: 'fields', service: () => TestBed.inject(FieldService) },
])('اتصال رابط اصلی $kind', ({ kind, service: getService }) => {
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('جزئیات UUID را می‌گیرد و فقط تغییر نام را PATCH می‌کند', () => {
    const item = buildReference();
    getService().update(item.id, { name: 'نام تازه', parentId: null, parent: null, status: 1 }).subscribe();
    http.expectOne(`${environment.apiUrl}/${kind}/${item.id}`).flush(buildEnvelope(item));
    const request = http.expectOne(`${environment.apiUrl}/${kind}/${item.id}`);
    expect(request.request.method).toBe('PATCH'); expect(request.request.body).toEqual({ name: 'نام تازه' });
    request.flush(buildEnvelope({ ...item, name: 'نام تازه' }));
  });

  it('در ایجاد فقط قرارداد بولی جدید را می‌فرستد', () => {
    const item = buildReference();
    const service = getService();
    service.create({ name: item.name, status: 1, parentId: null, parent: null }).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/${kind}`);
    expect(request.request.body).toEqual({ name: item.name, status: true, parentId: null });
    request.flush(buildEnvelope(item));
  });

  it('وضعیت نمایشی را به bool و صفحه‌بندی واقعی را به جدول اصلی نگاشت می‌کند', () => {
    const item = buildReference();
    const service = getService();
    const received = vi.fn();
    service.list(new HttpParams().set('page', 2).set('status', 2)).subscribe(received);
    const request = http.expectOne(request => request.url === `${environment.apiUrl}/${kind}`);
    expect(request.request.params.get('status')).toBe('false');
    expect(request.request.params.get('page')).toBe('2');
    request.flush(buildEnvelope(buildReferencePage([item])));
    http.expectOne(request => request.url === `${environment.apiUrl}/${kind}/all`).flush(buildEnvelope({ items: [item] }));
    expect(received).toHaveBeenCalledWith(expect.objectContaining({ data: [expect.objectContaining({ id: item.id, status: 1 })], meta: expect.objectContaining({ total: 1, perPage: 20 }) }));
  });
});
