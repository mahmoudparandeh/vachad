import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { buildManagedRole, buildPermission } from '../testing/access-control.factory';
import { buildEnvelope } from '../testing/reference.factory';
import { AccessControlService } from './access-control.service';

describe('AccessControlService actual contracts', () => {
  let service: AccessControlService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AccessControlService); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('reads the permission catalog as a direct array with only search', () => {
    const permission = buildPermission(); const received = vi.fn();
    service.permissions('شهر').subscribe(received);
    const request = http.expectOne((req) => req.url.endsWith('/permissions'));
    expect(request.request.params.keys()).toEqual(['search']);
    request.flush(buildEnvelope([permission]));
    expect(received).toHaveBeenCalledWith([permission]);
  });
  it('reads role detail including assigned permissions from the dedicated UUID URL', () => {
    const role = buildManagedRole(); const received = vi.fn();
    service.get(role.id).subscribe(received);
    http.expectOne(`${environment.apiUrl}/roles/${role.id}`).flush(buildEnvelope(role));
    expect(received).toHaveBeenCalledWith(role);
  });
  it('replaces the role permission set explicitly, including an intentional empty set', () => {
    const role = buildManagedRole();
    service.replacePermissions(role.id, []).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/roles/${role.id}/permissions`);
    expect(request.request.method).toBe('POST'); expect(request.request.body).toEqual({ permissionIds: [] });
    request.flush(buildEnvelope({ roleId: role.id, permissions: [] }));
  });
  it('deletes a role through the roles API and never the units API', () => {
    const role = buildManagedRole();
    service.delete(role.id).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/roles/${role.id}`);
    expect(request.request.method).toBe('DELETE'); request.flush(buildEnvelope(null));
    http.expectNone((req) => req.url.includes('/units'));
  });
  it('uses partial PATCH without inventing role status or permission properties', () => {
    const role = buildManagedRole();
    service.update(role.id, { name: 'نام جدید' }).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/roles/${role.id}`);
    expect(request.request.method).toBe('PATCH'); expect(request.request.body).toEqual({ name: 'نام جدید' }); request.flush(buildEnvelope(role));
  });
});
