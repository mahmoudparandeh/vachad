import type { CompanyResponseDto, CompanionResponseDto, CreateUnifiedCompanionDto, CreateUnifiedPersonnelDto, CreateUnifiedUserDto, PersonResponseDto, PersonnelResponseDto, UserResponseDto } from '../api/generated-contracts';

export const fixtureIds = { person: '01900000-0000-4000-8000-000000000101', user: '01900000-0000-4000-8000-000000000102', personnel: '01900000-0000-4000-8000-000000000103', companion: '01900000-0000-4000-8000-000000000104', company: '01900000-0000-4000-8000-000000000105', role: '01900000-0000-4000-8000-000000000106' } as const;
export function buildPerson(overrides: Partial<PersonResponseDto> = {}): PersonResponseDto {
  return { id: fixtureIds.person, firstName: 'شخص', lastName: 'آزمایشی', nationalCode: '0012345679', fatherName: 'نام پدر', phone: '09120000000', gender: 'NOT_SPECIFIED', birthDate: '2000-02-29', ...overrides };
}
export function buildCompany(overrides: Partial<CompanyResponseDto> = {}): CompanyResponseDto {
  return { id: fixtureIds.company, name: 'شرکت آزمایشی', type: 'TYPE_1', parentId: null, phone: null, status: true, createdAt: '2026-12-07T00:00:00.000Z', updatedAt: '2026-12-07T00:00:00.000Z', deletedAt: null, parent: null, representatives: [], ...overrides };
}
export function buildUser(overrides: Partial<UserResponseDto> = {}): UserResponseDto {
  return { id: fixtureIds.user, person: buildPerson(), firstName: 'نام مسطح ماسک‌شده', lastName: 'نباید استفاده شود', nationalCode: '001****679', phone: '0912***0000', status: 'ACTIVE', hasPassword: false, roles: [{ id: fixtureIds.role, name: 'نقش آزمایشی', slug: 'fixture' }], avatar: null, deletedAt: null, createdAt: '2026-12-07T00:00:00.000Z', updatedAt: '2026-12-07T00:00:00.000Z', ...overrides };
}
export function buildPersonnel(overrides: Partial<PersonnelResponseDto> = {}): PersonnelResponseDto {
  return { id: fixtureIds.personnel, personId: fixtureIds.person, companyId: fixtureIds.company, personnelCode: 'EMP-001', status: 'UNDER_REVIEW', organizationalStatus: 'APPROVED', cityId: null, unitId: null, positionId: null, fieldId: null, createdAt: '2026-12-07T00:00:00.000Z', updatedAt: '2026-12-07T00:00:00.000Z', person: buildPerson(), company: { id: fixtureIds.company, name: 'شرکت آزمایشی', type: 'TYPE_1' }, city: null, unit: null, position: null, field: null, ...overrides };
}
export function buildCompanion(overrides: Partial<CompanionResponseDto> = {}): CompanionResponseDto {
  return { id: fixtureIds.companion, personId: fixtureIds.person, parentId: fixtureIds.personnel, relationship: 'CHILD', cityId: null, city: null, parent: { id: fixtureIds.personnel, personnelCode: 'EMP-001', companyId: fixtureIds.company }, person: buildPerson({ firstName: 'همراه' }), createdAt: '2026-12-07T00:00:00.000Z', updatedAt: '2026-12-07T00:00:00.000Z', ...overrides };
}
export const buildPage = <T>(items: T[]) => ({ items, meta: { page: 1, limit: 20, total: items.length, totalPages: items.length ? 1 : 0 } });
export function buildUserCreate(): CreateUnifiedUserDto {
  const { id: _id, ...person } = buildPerson();
  return { person, user: { roleIds: [fixtureIds.role], status: 'ACTIVE' } };
}
export function buildPersonnelCreate(): CreateUnifiedPersonnelDto {
  const { id: _id, ...person } = buildPerson();
  return { person, personnel: { companyId: fixtureIds.company, personnelCode: 'EMP-001', status: 'UNDER_REVIEW', organizationalStatus: 'APPROVED' } };
}
export function buildCompanionCreate(): CreateUnifiedCompanionDto {
  const { id: _id, ...person } = buildPerson();
  return { person, companion: { parentId: fixtureIds.personnel, relationship: 'CHILD', cityId: null } };
}
