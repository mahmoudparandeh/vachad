import { Action } from '../../../core/model/action';
import { BaseDto, BaseSearchRequest } from '../../../core/model/base';
import { CityStatus } from './city.enum';

export interface CityDto extends Omit<BaseDto, 'id'> {
  id: string;
  name: string;
  status: CityStatus;
  parent: CityDto | null;
  parentId: string | null;
}

export interface CityActionEvent {
  action: Action;
  city: CityDto;
}

export interface CityFormValue {
  id?: string;
  name: string;
  status: CityStatus;
  parentId: string | null;
  parent: CityDto | null;
}

export interface CityRequest extends BaseSearchRequest {
  status?: CityStatus;
}
