import type { PersonInputDto, PersonResponseDto } from '../../../core/api/generated-contracts';
import { BaseDto, BaseSearchRequest } from '../../../core/model/base';
import { CityDto } from '../../configuration/model/city.model';
import { OrganizationStatus, PersonnelStatus } from './personnel.enum';
import { PersonnelDto } from './personnel.model';

export interface RelatedPersonnelDto extends Omit<BaseDto, 'id'> {
  id: string | number;
  person?: PersonResponseDto;
  avatar: string | null;
  name: string;
  lastName: string;
  fatherName: string | null;
  mobileNumber: string;
  nationalId: string;
  gender: 'Male' | 'Female' | 'Other' | 'NotSpecified' | null;
  relationWithParent: 'child' | 'mother' | 'spouse' | 'father';
  birthdate: string | null;
  cityId: CityDto['id'] | number | null;
  status: PersonnelStatus | null;
  orgStatus: OrganizationStatus | null;
  parentId: string | number;
  city: Pick<CityDto, 'id' | 'name'> | null;
  parent: Pick<PersonnelDto, 'id' | 'name' | 'lastName'>;
}

export interface RelatedPersonnelFormValue {
  id?: string | number;
  person?: PersonResponseDto;
  identity?: PersonInputDto;
  name: string;
  lastName: string;
  mobileNumber: string;
  nationalId: string;
  fatherName: string | null;
  gender: RelatedPersonnelDto['gender'];
  cityId: CityDto['id'] | number | null;
  birthDate: string | null;
  avatar: string | null;
  relation: RelatedPersonnelDto['relationWithParent'];
  status: PersonnelStatus | null;
  orgStatus: OrganizationStatus | null;
}

export interface RelatedPersonnelActionEvent {
  action: 'edit' | 'view' | 'delete';
  relatedPersonnel: RelatedPersonnelDto;
}

export interface RelatedPersonnelRequest extends BaseSearchRequest {
  parentId?: string | number;
}
