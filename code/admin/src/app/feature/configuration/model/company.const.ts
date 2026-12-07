import { CompanyStatus } from './company.enum';
import { CompanyFormValue } from './company.model';

export const COMPANY_FORM_ID = 'company-create-form';
export type CompanyLevel = 1 | 2 | 3 | 4;
const LEVELS_WITH_PARENT: readonly CompanyLevel[] = [2, 3, 4];

export function levelRequiresParent(level: CompanyLevel): boolean {
  return LEVELS_WITH_PARENT.includes(level);
}

export const EMPTY_VALUE: CompanyFormValue = {
  type: 1,
  name: '',
  phoneNumber: '',
  parentId: null,
  status: CompanyStatus.Active,
  members: [],
};
