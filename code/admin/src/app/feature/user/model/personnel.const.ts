import { OrganizationStatus, PersonnelStatus } from './personnel.enum';
import { PersonnelFormValue } from './personnel.model';

export const EMPTY_PERSONNEL: PersonnelFormValue = {
  name: '',
  lastName: '',
  personnelCode: '',
  mobileNumber: '',
  nationalId: '',
  fatherName: '',
  positionId: null,
  unitId: null,
  gender: null,
  cityId: null,
  companyId: null,
  birthDate: '',
  orgStatus: OrganizationStatus.UnderReview,
  avatar: null,
  status: PersonnelStatus.UnderReview,
};
