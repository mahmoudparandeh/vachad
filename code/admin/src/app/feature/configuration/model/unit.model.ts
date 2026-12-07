import { Action } from '../../../core/model/action';
import { BaseDto, BaseSearchRequest } from '../../../core/model/base';

import { UnitStatus } from './unit.enum';
import { OriginalReferenceDto, OriginalReferenceFormValue } from '../service/original-reference-adapter';

export interface UnitDto extends OriginalReferenceDto {}

export interface UnitRequest extends BaseSearchRequest {
  status?: UnitStatus;
}

export interface UnitActionEvent {
  action: Action;
  unit: UnitDto;
}

export interface UnitFormValue extends OriginalReferenceFormValue {}
