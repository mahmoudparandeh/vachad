import { Action } from '../../../core/model/action';
import { BaseSearchRequest } from '../../../core/model/base';
import { FieldStatus } from './field.enum';
import { ReferenceView, OriginalReferenceFormValue } from '../service/original-reference-adapter';

export interface FieldView extends ReferenceView {}

export interface FieldActionEvent {
  action: Action;
  field: FieldView;
}

export interface FieldFormValue extends OriginalReferenceFormValue {}

export interface FieldRequest extends BaseSearchRequest {
  status?: FieldStatus;
}
