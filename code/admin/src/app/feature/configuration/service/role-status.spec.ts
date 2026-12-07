import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { buildManagedRole, buildRoleForm } from '../../../core/testing/access-control.factory';
import { buildEnvelope } from '../../../core/testing/reference.factory';
import { RoleStatus } from '../model/role.enum';
import { RoleService } from './role';

describe('original role status API boundary', () => {
  let http: HttpTestingController;
  let service: RoleService;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(RoleService);
  });
  afterEach(() => http.verify());

  it.each([[RoleStatus.Active, true], [RoleStatus.Deactive, false]] as const)('creates status %s as the Boolean %s and retains the slug', async (status, expected) => {
    const pending = firstValueFrom(service.create(buildRoleForm({ status })));
    const request = http.expectOne(`${environment.apiUrl}/roles`);
    expect(request.request.body).toEqual({ name: 'نقش نمونه', slug: 'sample-role', description: undefined, status: expected });
    request.flush(buildEnvelope(buildManagedRole({ status: expected, permissions: [] })));
    expect((await pending).status).toBe(status);
  });

  it.each([[RoleStatus.Deactive, true, false], [RoleStatus.Active, false, true]] as const)('patches only a changed status %s as Boolean', async (status, original, expected) => {
    const role = buildManagedRole({ status: original, permissions: [] });
    const pending = firstValueFrom(service.update(role.id, buildRoleForm({ status })));
    http.expectOne(`${environment.apiUrl}/roles/${role.id}`).flush(buildEnvelope(role));
    const patch = http.expectOne(`${environment.apiUrl}/roles/${role.id}`);
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ status: expected });
    patch.flush(buildEnvelope({ ...role, status: expected }));
    expect((await pending).status).toBe(status);
  });

  it('preserves an omitted status when patching another field', async () => {
    const role = buildManagedRole({ status: false, permissions: [] });
    const { status: _status, ...body } = buildRoleForm({ name: 'نام تازه' });
    // Existing callers may omit status; the adapter must not enable the role.
    const pending = firstValueFrom(service.update(role.id, body));
    http.expectOne(`${environment.apiUrl}/roles/${role.id}`).flush(buildEnvelope(role));
    const patch = http.expectOne(`${environment.apiUrl}/roles/${role.id}`);
    expect(patch.request.body).toEqual({ name: 'نام تازه' });
    patch.flush(buildEnvelope({ ...role, name: body.name }));
    expect((await pending).status).toBe(RoleStatus.Deactive);
  });
});
