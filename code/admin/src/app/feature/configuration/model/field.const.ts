import { FieldStatus } from './field.enum';
import { FieldFormValue } from './field.model';

export const FIELD_FORM_ID = 'field-create-form';

export const EMPTY_VALUE: FieldFormValue = {
  name: '',
  status: FieldStatus.Active,
  parent: null,
  parentId: null,
};
