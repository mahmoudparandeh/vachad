import type { PersonResponseDto, ReferenceResponseDto, CompanyResponseDto, UserRoleSummaryDto } from '../../../core/api/generated-contracts';
export type { UserFormValue } from '../../../core/people/user-form.model';
import type { BaseSearchRequest } from '../../../core/model/base';
import type { OrganizationStatus, PersonnelStatus } from './personnel-status';

/** Flattened presentation fields required by the original tables; never an API payload. */
export interface UserView {
  id: string | number;
  person?: PersonResponseDto;
  avatarFileId?: string | null;
  deleted?: boolean;
  nationalId: string;
  companyId: string | number | null;
  name: string;
  lastName: string;
  fatherName: string | null;
  mobileNumber: string;
  avatar: string | null;
  status: PersonnelStatus | null;
  createdAt: string;
  updatedAt: string | null;
  personnelCode: string | null;
  gender: number | null;
  birthdate: string | null;
  unitId: string | number | null;
  positionId: string | number | null;
  cityId: string | number | null;
  orgStatus: OrganizationStatus | null;
  rejectReason: string | null;
  parentId: string | number | null;
  relationWithParent: string | null;
  whitedUntil: string | null;
  company: Pick<CompanyResponseDto, 'id' | 'name'> | null;
  roles: UserRoleSummaryDto[];
  relativesCount: number;
  isAdmin: boolean | null;
  city: Pick<ReferenceResponseDto, 'id' | 'name'> | null;
  unit: Pick<ReferenceResponseDto, 'id' | 'name'> | null;
  position: Pick<ReferenceResponseDto, 'id' | 'name'> | null;
}

export interface UserRequest extends BaseSearchRequest {
  isAdmin?: boolean;
  mobileNumber?: string;
  nationalId?: string;
  roleIds?: Array<string | number>;
}

export interface UserActionEvent {
  action: 'edit' | 'view' | 'delete';
  user: UserView;
}
