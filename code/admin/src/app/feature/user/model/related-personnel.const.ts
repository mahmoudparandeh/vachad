import { OrganizationStatus, PersonnelStatus } from './personnel.enum';
import { RelatedPersonnelFormValue } from './related-personnel.model';

export const EMPTY_RELATED_PERSONNEL: RelatedPersonnelFormValue = {
  name: '',
  lastName: '',
  mobileNumber: '',
  nationalId: '',
  avatar: null,
  birthDate: null,
  fatherName: null,
  gender: 'Male',
  cityId: null,
  relation: 'child',
  status: PersonnelStatus.UnderReview,
  orgStatus: OrganizationStatus.UnderReview,
};

export const RELATED_PERSONNEL_FORM_ID = 'related-personnel-form';
export const RELATED_PERSONNEL_LOOKUP_STORE_ID = 'related-personnel-form';
export const RELATED_PERSONNEL_LOOKUP_PARAMS = { page: -1, limit: 10 };
