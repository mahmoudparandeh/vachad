import { TestBed } from '@angular/core/testing';
import { HttpParams, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { buildCompany } from '../../../core/testing/business.factory';
import { buildEnvelope } from '../../../core/testing/reference.factory';
import { CompanyService } from './company';

describe('اتصال شرکت به برد اصلی', () => {
  it('گروه‌بندی واقعی چهارکلیدی را بدون پارامتر صفحه‌بندی دریافت می‌کند', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController); const received = vi.fn(); const company = buildCompany();
    TestBed.inject(CompanyService).list(new HttpParams().set('page', 1).set('limit', 20)).subscribe(received);
    const request = http.expectOne(request => request.url === `${environment.apiUrl}/companies/type-based`);
    expect(request.request.params.has('page')).toBe(false); expect(request.request.params.has('limit')).toBe(false);
    request.flush(buildEnvelope({ '1': [company], '2': [], '3': [], '4': [] }));
    expect(received).toHaveBeenCalledWith({ '1': [expect.objectContaining({ id: company.id, type: 1, status: 1, phoneNumber: '' })], '2': [], '3': [], '4': [] });
    http.verify();
  });
});
