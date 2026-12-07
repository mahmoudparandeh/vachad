import type { PaginationMetaDto, PersonInputDto, PersonResponseDto, UpdatePersonInputDto } from '../../../core/api/generated-contracts';
import type { PaginationMeta } from '../../../core/model/pagination';
import { toEnglishDigits } from '../../../core/util/auth.helper';

export type OriginalIdentityValue = {
  name: string; lastName: string; nationalId: string; mobileNumber: string;
  fatherName?: string | null; birthDate?: string | null; gender?: string | number | null;
  person?: PersonResponseDto; identity?: PersonInputDto;
};

export function originalPagination(meta: PaginationMetaDto): PaginationMeta {
  return { total: meta.total, perPage: meta.limit, currentPage: meta.page, lastPage: meta.totalPages, firstPage: 1, firstPageUrl: '', lastPageUrl: '', nextPageUrl: '', previousPageUrl: null };
}

export function originalPerson(person: PersonResponseDto) {
  return { person, name: person.firstName, lastName: person.lastName, nationalId: person.nationalCode, mobileNumber: person.phone ?? '', fatherName: person.fatherName, birthdate: person.birthDate, gender: person.gender === 'MALE' ? 'Male' as const : person.gender === 'FEMALE' ? 'Female' as const : person.gender === 'OTHER' ? 'Other' as const : 'NotSpecified' as const };
}

export function identityInput(value: OriginalIdentityValue): PersonInputDto {
  if (value.identity) return value.identity;
  return {
    nationalCode: toEnglishDigits(value.nationalId).trim(), firstName: value.name.trim(), lastName: value.lastName.trim(), phone: toEnglishDigits(value.mobileNumber).trim() || null,
    ...(value.fatherName !== undefined ? { fatherName: value.fatherName?.trim() || null } : {}),
    ...(value.birthDate !== undefined ? { birthDate: value.birthDate || null } : {}),
    ...(value.gender !== undefined ? { gender: value.gender === 'Male' || value.gender === 'MALE' ? 'MALE' : value.gender === 'Female' || value.gender === 'FEMALE' ? 'FEMALE' : value.gender === 'Other' || value.gender === 'OTHER' ? 'OTHER' : value.gender === 'NotSpecified' ? 'NOT_SPECIFIED' : value.person?.gender ?? 'NOT_SPECIFIED' } : {}),
  };
}

export function identityChanges(value: OriginalIdentityValue, original: PersonResponseDto, allowed: boolean): UpdatePersonInputDto | undefined {
  if (!allowed) return undefined;
  const input = identityInput(value);
  const changes: UpdatePersonInputDto = {};
  for (const key of ['firstName', 'lastName', 'phone', 'fatherName', 'birthDate', 'gender'] as const) {
    if (input[key] !== undefined && input[key] !== original[key]) Object.assign(changes, { [key]: input[key] });
  }
  return Object.keys(changes).length ? changes : undefined;
}

export function uuid(value: string | number | null | undefined): string {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value)) throw new Error('شناسه باید UUID معتبر باشد.');
  return value;
}

export const reviewStatus = (value: number | null | undefined) => value === 1 ? 'APPROVED' as const : value === 2 ? 'REJECTED' as const : 'UNDER_REVIEW' as const;
export const originalReviewStatus = (value: string) => value === 'APPROVED' ? 1 : value === 'REJECTED' ? 2 : 0;
