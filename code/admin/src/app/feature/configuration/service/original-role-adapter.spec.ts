import { TestBed } from '@angular/core/testing';
import { HttpParams, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../../environments/environment';
import { buildManagedRole } from '../../../core/testing/access-control.factory';
import { buildEnvelope } from '../../../core/testing/reference.factory';
import { RoleService } from './role';
import { RoleStatus } from '../model/role.enum';

describe('اتصال نقش به رابط اصلی', () => {
  it('envelope واقعی را برای جدول اصلی با UUID و بدون وضعیت ساختگی تبدیل می‌کند', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const received = vi.fn();
    const role = buildManagedRole();
    TestBed.inject(RoleService).list(new HttpParams().set('page', 1)).subscribe(received);
    http.expectOne(request => request.url === `${environment.apiUrl}/roles`).flush(buildEnvelope({ items: [role], meta: { page: 1, limit: 20, total: 1, totalPages: 1 } }));
    expect(received).toHaveBeenCalledWith(expect.objectContaining({ data: [expect.objectContaining({ id: role.id, slug: role.slug, status: RoleStatus.Active })] }));
    http.verify();
  });
});
