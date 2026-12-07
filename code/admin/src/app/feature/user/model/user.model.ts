import type { PersonInputDto, PersonResponseDto } from '../../../core/api/generated-contracts';
import type { BaseSearchRequest } from '../../../core/model/base';
import { CityDto } from '../../configuration/model/city.model';
import { CompanyDto } from '../../configuration/model/company.model';
import { PostDto } from '../../configuration/model/post.model';
import { RoleDto } from '../../configuration/model/role.model';
import { UnitDto } from '../../configuration/model/unit.model';
import { OrganizationStatus, PersonnelStatus } from './personnel.enum';

/** User record returned by the existing admin users API, including its preloaded relations. */
export interface UserDto {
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
  company: Pick<CompanyDto, 'id' | 'name'> | null;
  roles: RoleDto[];
  relativesCount: number;
  isAdmin: boolean | null;
  city: Pick<CityDto, 'id' | 'name'> | null;
  unit: Pick<UnitDto, 'id' | 'name'> | null;
  position: Pick<PostDto, 'id' | 'name'> | null;
}

export interface UserRequest extends BaseSearchRequest {
  isAdmin?: boolean;
  mobileNumber?: string;
  nationalId?: string;
  roleIds?: RoleDto['id'][];
}

export interface UserActionEvent {
  action: 'edit' | 'view' | 'delete';
  user: UserDto;
}

/** Local form data; persistence belongs to the consuming user container. */
export interface UserFormValue {
  person?: PersonResponseDto;
  identity?: PersonInputDto;
  avatarFileId?: string | null;
  id?: UserDto['id'];
  name: UserDto['name'];
  lastName: UserDto['lastName'];
  mobileNumber: UserDto['mobileNumber'];
  avatar: UserDto['avatar'];
  nationalId: NonNullable<UserDto['nationalId']>;
  isAdmin: UserDto['isAdmin'];
  roleIds: RoleDto['id'][];
}
