import type { ApiOperations, PersonInputDto, PersonResponseDto } from '../../../core/api/generated-contracts';
import type { BaseSearchRequest } from '../../../core/model/base';
import type { OrganizationStatus, PersonnelStatus } from './personnel-status';
import type { UserView } from './user.model';

type PersonnelQuery = ApiOperations['GET /personnel']['query'];

/** Original personnel table fields, mapped from generated PersonnelResponseDto in the service. */
export type PersonnelView = Pick<
  UserView,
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
  status?: NonNullable<PersonnelQuery['status']>;
  orgStatus?: NonNullable<PersonnelQuery['organizationalStatus']>;
  personnelCode?: PersonnelQuery['personnelCode'];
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
  gender: PersonnelView['gender'];
  cityId: string | number | null;
  companyId: string | number | null;
  birthDate: string | null;
  orgStatus: OrganizationStatus | null;
  avatar: string | null;
  status: PersonnelStatus | null;
}

export interface PersonnelActionEvent {
  action: 'edit' | 'view' | 'delete' | 'relation';
  personnel: PersonnelView;
}

export const PERSONNEL_PAGE_SIZE = 20;
export const PERSONNEL_FIRST_PAGE = 1;
