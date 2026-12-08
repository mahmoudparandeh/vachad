import { Action } from '../../../core/model/action';
import { BaseSearchRequest } from '../../../core/model/base';
import { CityStatus } from './city.enum';
import type { ReferenceView, ReferenceFormValue } from './reference.model';

export type CityView = ReferenceView;

export interface CityActionEvent {
  action: Action;
  city: CityView;
}

export type CityFormValue = ReferenceFormValue;

export interface CityRequest extends BaseSearchRequest {
  status?: CityStatus;
}
