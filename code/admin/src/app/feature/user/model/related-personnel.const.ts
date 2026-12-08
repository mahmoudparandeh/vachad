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
  status: 'UNDER_REVIEW',
  orgStatus: 'UNDER_REVIEW',
};

export const RELATED_PERSONNEL_FORM_ID = 'related-personnel-form';
export const RELATED_PERSONNEL_LOOKUP_STORE_ID = 'related-personnel-form';
export const RELATED_PERSONNEL_LOOKUP_PARAMS = { page: -1, limit: 10 };
