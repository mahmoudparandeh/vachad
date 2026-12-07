import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { buildEnvelope, buildReference } from '../../../core/testing/reference.factory';
import { CityStatus } from '../model/city.enum';
import { CityService } from './city';

describe('اتصال API جدید به فرم اصلی شهر', () => {
  let service: CityService; let http: HttpTestingController;
  beforeEach(() => { TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }); service = TestBed.inject(CityService); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());

  it('در ایجاد، UUID والد و وضعیت بولی را بدون فیلدهای نمایشی ارسال می‌کند', () => {
    const item = buildReference();
    service.create({ name: item.name, parentId: item.id, parent: null, status: CityStatus.Deactive }).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/cities`);
    expect(request.request.body).toEqual({ name: item.name, parentId: item.id, status: false });
    request.flush(buildEnvelope(item));
  });

  it('ویرایش از جزئیات واقعی مقایسه می‌شود و فقط تغییر نام را PATCH می‌کند', () => {
    const item = buildReference();
    service.update(item.id, { name: 'نام تازه', parentId: null, parent: null, status: CityStatus.Active }).subscribe();
    http.expectOne(`${environment.apiUrl}/cities/${item.id}`).flush(buildEnvelope(item));
    const request = http.expectOne(`${environment.apiUrl}/cities/${item.id}`);
    expect(request.request.method).toBe('PATCH'); expect(request.request.body).toEqual({ name: 'نام تازه' });
    request.flush(buildEnvelope({ ...item, name: 'نام تازه' }));
  });
});
