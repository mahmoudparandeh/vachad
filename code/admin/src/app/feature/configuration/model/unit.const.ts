import { UnitStatus } from './unit.enum';
import { UnitFormValue } from './unit.model';

export const UNIT_FORM_ID = 'unit-create-form';

export const EMPTY_VALUE: UnitFormValue = {
  name: '',
  status: UnitStatus.Active,
  parentId: null,
  parent: null,
};
