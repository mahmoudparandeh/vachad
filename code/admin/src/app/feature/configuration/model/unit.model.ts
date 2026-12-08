import { Action } from '../../../core/model/action';
import { BaseSearchRequest } from '../../../core/model/base';

import { UnitStatus } from './unit.enum';
import { ReferenceView, OriginalReferenceFormValue } from '../service/original-reference-adapter';

export interface UnitView extends ReferenceView {}

export interface UnitRequest extends BaseSearchRequest {
  status?: UnitStatus;
}

export interface UnitActionEvent {
  action: Action;
  unit: UnitView;
}

export interface UnitFormValue extends OriginalReferenceFormValue {}
