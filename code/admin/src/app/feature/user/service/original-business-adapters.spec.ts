import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HttpParams } from '@angular/common/http';
import { buildUser, buildPage, buildPerson, buildPersonnel, buildCompanion, fixtureIds } from '../../../core/testing/business.factory';
import { buildEnvelope, buildReference } from '../../../core/testing/reference.factory';
import { UserService } from './user';
import { PersonnelService } from './personnel';
import { RelatedPersonnelService } from './related-personnel';
import { SessionService } from '../../../core/service/session.service';
import { identityInput, originalPerson } from './original-person-adapter';

describe('original user presentation adapter', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('maps the unified Person and pagination into the original table without changing UUIDs', () => {
    const user = buildUser();
    let result: unknown;
    TestBed.inject(UserService).list(new HttpParams().set('page', 1).set('limit', 20)).subscribe(value => result = value);
    TestBed.inject(HttpTestingController).expectOne(request => request.url.endsWith('/users')).flush(buildEnvelope(buildPage([user])));
    expect(result).toMatchObject({ data: [{ id: user.id, name: user.person.firstName, nationalId: user.person.nationalCode, isAdmin: true }], meta: { currentPage: 1, perPage: 20 } });
  });
  it('omits unchanged roles and avatar while patching only the changed Person field', () => {
    const original = buildUser();
    vi.spyOn(TestBed.inject(SessionService), 'hasPermission').mockReturnValue(true);
    const service = TestBed.inject(UserService);
    const http = TestBed.inject(HttpTestingController);
    service.update(original.id, { id: original.id, name: 'نام ویرایش‌شده', lastName: original.person.lastName, nationalId: original.person.nationalCode, mobileNumber: original.person.phone ?? '', avatar: null, avatarFileId: null, isAdmin: true, roleIds: [fixtureIds.role] }).subscribe();
    http.expectOne(request => request.method === 'GET' && request.url.endsWith('/' + original.id)).flush(buildEnvelope(original));
    const patch = http.expectOne(request => request.method === 'PATCH');
    expect(patch.request.body).toEqual({ person: { firstName: 'نام ویرایش‌شده' } });
    patch.flush(buildEnvelope(original));
  });
  it('does not write Person without permission and treats an empty roles array as explicit replacement', () => {
    const original = buildUser();
    vi.spyOn(TestBed.inject(SessionService), 'hasPermission').mockReturnValue(false);
    TestBed.inject(UserService).update(original.id, { name: 'تغییر غیرمجاز', lastName: original.person.lastName, nationalId: original.person.nationalCode, mobileNumber: original.person.phone ?? '', avatar: null, isAdmin: true, roleIds: [] }).subscribe();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(request => request.method === 'GET').flush(buildEnvelope(original));
    const patch = http.expectOne(request => request.method === 'PATCH');
    expect(patch.request.body).toEqual({ user: { roleIds: [] } });
    patch.flush(buildEnvelope(original));
  });
  it('changes only the personnel review state and deliberately clears a nullable city reference', () => {
    const original = buildPersonnel({ cityId: fixtureIds.company });
    TestBed.inject(PersonnelService).update(original.id, { id: original.id, name: original.person.firstName, lastName: original.person.lastName, nationalId: original.person.nationalCode, mobileNumber: original.person.phone ?? '', personnelCode: original.personnelCode, companyId: original.companyId, cityId: null, unitId: null, positionId: null, fieldId: null, fatherName: original.person.fatherName, gender: null, birthDate: original.person.birthDate, status: 'REJECTED', orgStatus: 'APPROVED', avatar: null }).subscribe();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(request => request.method === 'GET').flush(buildEnvelope(original));
    const patch = http.expectOne(request => request.method === 'PATCH');
    expect(patch.request.body).toEqual({ personnel: { cityId: null, status: 'REJECTED' } });
    patch.flush(buildEnvelope(original));
  });
  it('loads all companions with the Personnel profile UUID and no pagination', () => {
    const item = buildCompanion();
    TestBed.inject(RelatedPersonnelService).all(new HttpParams().set('parentId', fixtureIds.personnel).set('page', -1).set('limit', 10)).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(request => request.url.endsWith('/personnel-companions/all'));
    expect(request.request.params.keys()).toEqual(['parentId']);
    expect(request.request.params.get('parentId')).toBe(fixtureIds.personnel);
    request.flush(buildEnvelope([item]));
  });
  it('patches a companion relationship without reassigning Person or parent', () => {
    const item = buildCompanion();
    TestBed.inject(RelatedPersonnelService).update(item.id, { name: item.person.firstName, lastName: item.person.lastName, nationalId: item.person.nationalCode, mobileNumber: item.person.phone ?? '', fatherName: item.person.fatherName, gender: null, cityId: null, birthDate: item.person.birthDate, avatar: null, status: null, orgStatus: null, relation: 'mother', parentId: fixtureIds.personnel }).subscribe();
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(request => request.method === 'GET').flush(buildEnvelope(item));
    const patch = http.expectOne(request => request.method === 'PATCH');
    expect(patch.request.body).toEqual({ companion: { relationship: 'MOTHER' } });
    patch.flush(buildEnvelope(item));
  });
  it('refuses legacy numeric identities before issuing HTTP', () => {
    expect(() => TestBed.inject(UserService).get(123)).toThrow('UUID');
    expect(() => TestBed.inject(PersonnelService).get(123)).toThrow('UUID');
    expect(() => TestBed.inject(RelatedPersonnelService).get(123)).toThrow('UUID');
    TestBed.inject(HttpTestingController).expectNone(() => true);
  });
  it.each(['MALE', 'FEMALE', 'OTHER', 'NOT_SPECIFIED'] as const)('preserves the %s gender through the original form adapter', gender => {
    const person = buildPerson({ gender });
    const view = originalPerson(person);
    expect(identityInput({ ...view, birthDate: person.birthDate }).gender).toBe(gender);
    expect(identityInput({ ...view, birthDate: person.birthDate }).birthDate).toBe('2000-02-29');
  });
  it('uses the actual singular roleId query for the original role filter', () => {
    TestBed.inject(UserService).list(new HttpParams().append('roleIds', fixtureIds.role)).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(request => request.url.endsWith('/users'));
    expect(request.request.params.get('roleId')).toBe(fixtureIds.role);
    expect(request.request.params.has('roleIds')).toBe(false);
    request.flush(buildEnvelope(buildPage([buildUser()])));
  });
  it('preserves inactive users and generated sorting from the table query', () => {
    TestBed.inject(UserService).list({ page: 2, limit: 10, isAdmin: false, sortBy: 'lastName', order: 'acs' }).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(request => request.url.endsWith('/users'));
    expect(request.request.params.get('status')).toBe('INACTIVE');
    expect(request.request.params.get('sortBy')).toBe('lastName');
    expect(request.request.params.get('sortOrder')).toBe('asc');
    request.flush(buildEnvelope(buildPage([])));
  });
  it('preserves the two independent personnel review filters and supported reference and sort fields', () => {
    TestBed.inject(PersonnelService).list({ page: 2, limit: 10, status: 'REJECTED', orgStatus: 'APPROVED', companyId: fixtureIds.company, cityId: buildReference().id, sortBy: 'personnelCode', order: 'acs' }).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(request => request.url.endsWith('/personnel'));
    expect(request.request.params.get('status')).toBe('REJECTED');
    expect(request.request.params.get('organizationalStatus')).toBe('APPROVED');
    expect(request.request.params.get('companyId')).toBe(fixtureIds.company);
    expect(request.request.params.get('cityId')).toBe(buildReference().id);
    expect(request.request.params.get('sortBy')).toBe('personnelCode');
    expect(request.request.params.get('sortOrder')).toBe('asc');
    request.flush(buildEnvelope(buildPage([])));
  });
  it('keeps backend personnel review statuses unchanged in the original view model', () => {
    const item = buildPersonnel({ status: 'REJECTED', organizationalStatus: 'APPROVED' });
    let result: { data: Array<{ status: string | null; orgStatus: string | null }> } | undefined;

    TestBed.inject(PersonnelService).list({ page: 1, limit: 20 }).subscribe(value => result = value);
    TestBed.inject(HttpTestingController).expectOne(request => request.url.endsWith('/personnel')).flush(buildEnvelope(buildPage([item])));

    expect(result?.data[0]).toMatchObject({ status: 'REJECTED', orgStatus: 'APPROVED' });
  });
  it('passes generated review status values from the original personnel filters through to the API query', () => {
    TestBed.inject(PersonnelService).list({ page: 1, limit: 20, status: 'UNDER_REVIEW', orgStatus: 'REJECTED' }).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(request => request.url.endsWith('/personnel'));
    expect(request.request.params.get('status')).toBe('UNDER_REVIEW');
    expect(request.request.params.get('organizationalStatus')).toBe('REJECTED');
    request.flush(buildEnvelope(buildPage([])));
  });
  it('does not translate legacy numeric personnel status filters into backend statuses', () => {
    TestBed.inject(PersonnelService).list({ page: 1, limit: 20, status: '1' }).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(request => request.url.endsWith('/personnel'));

    expect(request.request.params.has('status')).toBe(false);
    request.flush(buildEnvelope(buildPage([])));
  });
});
