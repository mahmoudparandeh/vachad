import type { PersonInputDto, PersonResponseDto } from '../../../core/api/generated-contracts';
import type { BaseSearchRequest } from '../../../core/model/base';
import { PersonnelStatus } from './personnel.enum';
import type { UserDto } from './user.model';

/** The personnel controller returns the shared user record without user-role preloads. */
export type PersonnelDto = Pick<
  UserDto,
  | 'id'
  | 'name'
  | 'lastName'
  | 'mobileNumber'
  | 'nationalId'
  | 'avatar'
  | 'status'
  | 'personnelCode'
  | 'createdAt'
  | 'updatedAt'
  | 'fatherName'
  | 'positionId'
  | 'unitId'
  | 'cityId'
  | 'companyId'
  | 'birthdate'
  | 'orgStatus'
  | 'relativesCount'
  | 'company'
  | 'position'
  | 'unit'
  | 'city'
> & { gender: 'Male' | 'Female' | 'Other' | 'NotSpecified' | null; person?: PersonResponseDto; fieldId?: string | number | null };

export interface PersonnelRequest extends BaseSearchRequest {
  status?: PersonnelStatus;
  personnelCode?: string;
}

export interface PersonnelFormValue {
  id?: string | number;
  person?: PersonResponseDto;
  identity?: PersonInputDto;
  fieldId?: string | number | null;
  name: string;
  lastName: string;
  personnelCode: string;
  mobileNumber: string;
  nationalId: string;
  fatherName: string | null;
  positionId: string | number | null;
  unitId: string | number | null;
  gender: PersonnelDto['gender'];
  cityId: string | number | null;
  companyId: string | number | null;
  birthDate: string | null;
  orgStatus: number | null;
  avatar: string | null;
  status: PersonnelStatus | null;
}

export interface PersonnelActionEvent {
  action: 'edit' | 'view' | 'delete' | 'relation';
  personnel: PersonnelDto;
}

export const PERSONNEL_PAGE_SIZE = 20;
export const PERSONNEL_FIRST_PAGE = 1;
