import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { buildCompany, buildCompanion, buildCompanionCreate, buildPage, buildPerson, buildPersonnel, buildPersonnelCreate, buildUser, buildUserCreate, fixtureIds } from '../testing/business.factory';
import { buildEnvelope } from '../testing/reference.factory';
import { CompaniesApiService } from '../companies/companies-api.service';
import { CompanionsApiService } from '../people/companions-api.service';
import { FilesApiService } from '../files/files-api.service';
import { PersonService } from '../people/person.service';
import { PersonnelApiService } from '../people/personnel-api.service';
import { UsersApiService } from '../people/users-api.service';

describe('Generated business API adapters', () => {
  let http: HttpTestingController;
  beforeEach(() => { TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] }); http = TestBed.inject(HttpTestingController); });
  afterEach(() => http.verify());
  it('unwraps users.items/meta and sends actual filters', () => {
    const result = vi.fn(); const page = buildPage([buildUser()]);
    TestBed.inject(UsersApiService).list({ page: 2, limit: 20, status: 'INACTIVE', deleted: 'only', roleId: fixtureIds.role }).subscribe(result);
    const request = http.expectOne(req => req.url.endsWith('/users'));
    expect(request.request.params.get('deleted')).toBe('only'); expect(request.request.params.get('page')).toBe('2');
    request.flush(buildEnvelope(page)); expect(result).toHaveBeenCalledWith(page);
  });
  it('gets authoritative user detail by UUID and uses nested Person rather than masked aliases', () => {
    const user = buildUser(); const result = vi.fn(); TestBed.inject(UsersApiService).get(user.id).subscribe(result);
    const request = http.expectOne(`${environment.apiUrl}/users/${user.id}`); request.flush(buildEnvelope(user));
    expect(result).toHaveBeenCalledWith(user); expect(user.person.nationalCode).toBe('0012345679');
  });
  it('creates a unified user with one business POST and no extra Person write', () => {
    const body = buildUserCreate(); TestBed.inject(UsersApiService).create(body).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/users`); expect(request.request.method).toBe('POST'); expect(request.request.body).toEqual(body); request.flush(buildEnvelope(buildUser()));
  });
  it('omits unchanged roles and the person segment in a business-only PATCH', () => {
    TestBed.inject(UsersApiService).update(fixtureIds.user, { user: { status: 'INACTIVE' } }).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/users/${fixtureIds.user}`); expect(request.request.method).toBe('PATCH'); expect(request.request.body).toEqual({ user: { status: 'INACTIVE' } }); request.flush(buildEnvelope(buildUser()));
  });
  it('preserves an intentional empty role replacement', () => {
    TestBed.inject(UsersApiService).update(fixtureIds.user, { user: { roleIds: [] } }).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/users/${fixtureIds.user}`); expect(request.request.body).toEqual({ user: { roleIds: [] } }); request.flush(buildEnvelope(buildUser()));
  });
  it('uses the dedicated status and restore routes', () => {
    const users = TestBed.inject(UsersApiService); users.status(fixtureIds.user, 'INACTIVE').subscribe();
    const status = http.expectOne(`${environment.apiUrl}/users/${fixtureIds.user}/status`); expect(status.request.body).toEqual({ status: 'INACTIVE' }); status.flush(buildEnvelope(buildUser()));
    users.restore(fixtureIds.user).subscribe(); const restore = http.expectOne(`${environment.apiUrl}/users/${fixtureIds.user}/restore`); expect(restore.request.method).toBe('POST'); restore.flush(buildEnvelope(buildUser()));
  });
  it('looks up a Person by the string national code including leading zeros', () => {
    const result = vi.fn(); TestBed.inject(PersonService).lookup('0012345679').subscribe(result);
    const request = http.expectOne(`${environment.apiUrl}/persons/lookup`); expect(request.request.body).toEqual({ nationalCode: '0012345679' }); request.flush(buildEnvelope({ exists: true, person: buildPerson() })); expect(result).toHaveBeenCalledWith({ exists: true, person: buildPerson() });
  });
  it('loads complete personnel selectors from the unpaginated /all array', () => {
    const result = vi.fn(); TestBed.inject(PersonnelApiService).all().subscribe(result);
    const request = http.expectOne(`${environment.apiUrl}/personnel/all`); expect(request.request.params.has('limit')).toBe(false); request.flush(buildEnvelope([buildPersonnel()])); expect(result).toHaveBeenCalledWith([buildPersonnel()]);
  });
  it('gets personnel detail independently and creates nested independent statuses', () => {
    const service = TestBed.inject(PersonnelApiService); service.get(fixtureIds.personnel).subscribe(); http.expectOne(`${environment.apiUrl}/personnel/${fixtureIds.personnel}`).flush(buildEnvelope(buildPersonnel()));
    const body = buildPersonnelCreate(); service.create(body).subscribe(); const request = http.expectOne(`${environment.apiUrl}/personnel`); expect(request.request.body).toEqual(body); request.flush(buildEnvelope(buildPersonnel()));
  });
  it('clears only the intentionally changed personnel reference', () => {
    TestBed.inject(PersonnelApiService).update(fixtureIds.personnel, { personnel: { cityId: null } }).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/personnel/${fixtureIds.personnel}`); expect(request.request.method).toBe('PATCH'); expect(request.request.body).toEqual({ personnel: { cityId: null } }); request.flush(buildEnvelope(buildPersonnel()));
  });
  it('requires a PersonnelProfile UUID for all companions and consumes a direct array', () => {
    const result = vi.fn(); TestBed.inject(CompanionsApiService).all({ parentId: fixtureIds.personnel }).subscribe(result);
    const request = http.expectOne(`${environment.apiUrl}/personnel-companions/all?parentId=${fixtureIds.personnel}`); expect(request.request.params.has('page')).toBe(false); request.flush(buildEnvelope([buildCompanion()])); expect(result).toHaveBeenCalledWith([buildCompanion()]);
  });
  it('loads dedicated companion detail and creates a unified companion without personId reassignment', () => {
    const service = TestBed.inject(CompanionsApiService); service.get(fixtureIds.companion).subscribe(); http.expectOne(`${environment.apiUrl}/personnel-companions/${fixtureIds.companion}`).flush(buildEnvelope(buildCompanion()));
    const body = buildCompanionCreate(); service.create(body).subscribe(); const request = http.expectOne(`${environment.apiUrl}/personnel-companions`); expect(request.request.body).toEqual(body); request.flush(buildEnvelope(buildCompanion()));
  });
  it('uses a partial companion PATCH with no unrelated identity segment', () => {
    TestBed.inject(CompanionsApiService).update(fixtureIds.companion, { companion: { relationship: 'SPOUSE' } }).subscribe(); const request = http.expectOne(`${environment.apiUrl}/personnel-companions/${fixtureIds.companion}`); expect(request.request.method).toBe('PATCH'); expect(request.request.body).toEqual({ companion: { relationship: 'SPOUSE' } }); request.flush(buildEnvelope(buildCompanion()));
  });
  it('consumes flat company /all and fixed-key /type-based rather than a hierarchy', () => {
    const service = TestBed.inject(CompaniesApiService); const all = vi.fn(); service.all({ status: false }).subscribe(all); const request = http.expectOne(`${environment.apiUrl}/companies/all?status=false`); request.flush(buildEnvelope([buildCompany()])); expect(all).toHaveBeenCalledWith([buildCompany()]);
    const board = { '1': [buildCompany()], '2': [], '3': [], '4': [] }; const result = vi.fn(); service.typeBased().subscribe(result); http.expectOne(`${environment.apiUrl}/companies/type-based`).flush(buildEnvelope(board)); expect(result).toHaveBeenCalledWith(board);
  });
  it('loads company detail and preserves representatives when omitted from PATCH', () => {
    const service = TestBed.inject(CompaniesApiService); service.get(fixtureIds.company).subscribe(); http.expectOne(`${environment.apiUrl}/companies/${fixtureIds.company}`).flush(buildEnvelope(buildCompany()));
    service.update(fixtureIds.company, { status: false, phone: null }).subscribe(); const request = http.expectOne(`${environment.apiUrl}/companies/${fixtureIds.company}`); expect(request.request.method).toBe('PATCH'); expect(request.request.body).toEqual({ status: false, phone: null }); request.flush(buildEnvelope(buildCompany()));
  });
  it('uploads an actual multipart File with visibility through the generated endpoint', () => {
    const file = new File(['fixture-image'], 'fixture.png', { type: 'image/png' }); TestBed.inject(FilesApiService).uploadAvatar(file).subscribe();
    const request = http.expectOne(`${environment.apiUrl}/files`); expect(request.request.method).toBe('POST');
    const uploaded: unknown = request.request.body.get('file');
    expect(uploaded).toBeInstanceOf(File);
    expect(uploaded).toMatchObject({ name: file.name, type: file.type, size: file.size });
    expect(request.request.body.get('visibility')).toBe('PUBLIC'); request.flush(buildEnvelope({ id: fixtureIds.user, url: '/fixture.png' }));
  });
  it.each([400, 403, 404, 409])('propagates HTTP %s rather than returning a false successful detail', status => {
    const error = vi.fn(); TestBed.inject(UsersApiService).get(fixtureIds.user).subscribe({ error }); http.expectOne(`${environment.apiUrl}/users/${fixtureIds.user}`).flush({}, { status, statusText: 'Failure' }); expect(error).toHaveBeenCalledOnce();
  });
});
