import { CityStatus } from './city.enum';
import { CityFormValue } from './city.model';

export const CITY_FORM_ID = 'city-create-form';

export const EMPTY_VALUE: CityFormValue = {
  name: '',
  status: CityStatus.Active,
  parent: null,
  parentId: null,
};
