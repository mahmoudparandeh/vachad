import type { CompanionResponseDto, PersonInputDto, PersonResponseDto } from '../../../core/api/generated-contracts';
import { BaseSearchRequest } from '../../../core/model/base';
import type { OrganizationStatus, PersonnelStatus } from './personnel-status';
import { PersonnelView } from './personnel.model';

export interface CompanionView extends Pick<CompanionResponseDto, 'createdAt'> {
  updatedAt: CompanionResponseDto['updatedAt'] | null;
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
  cityId: string | number | null;
  status: PersonnelStatus | null;
  orgStatus: OrganizationStatus | null;
  parentId: string | number;
  city: CompanionResponseDto['city'];
  parent: Pick<PersonnelView, 'id' | 'name' | 'lastName'>;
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
  gender: CompanionView['gender'];
  cityId: string | number | null;
  birthDate: string | null;
  avatar: string | null;
  relation: CompanionView['relationWithParent'];
  status: PersonnelStatus | null;
  orgStatus: OrganizationStatus | null;
}

export interface RelatedPersonnelActionEvent {
  action: 'edit' | 'view' | 'delete';
  relatedPersonnel: CompanionView;
}

export interface RelatedPersonnelRequest extends BaseSearchRequest {
  parentId?: string | number;
}
