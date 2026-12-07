import { Action } from '../../../core/model/action';
import { BaseDto, BaseSearchRequest } from '../../../core/model/base';
import { FieldStatus } from './field.enum';
import { OriginalReferenceDto, OriginalReferenceFormValue } from '../service/original-reference-adapter';

export interface FieldDto extends OriginalReferenceDto {}

export interface FieldActionEvent {
  action: Action;
  field: FieldDto;
}

export interface FieldFormValue extends OriginalReferenceFormValue {}

export interface FieldRequest extends BaseSearchRequest {
  status?: FieldStatus;
}
