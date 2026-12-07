import { Option } from './filter.interface';
import { FilterType } from './filter-type.enum';

export interface FilterResult {
  query: string;
  value: any;
  type: FilterType;
  options?: Option[];
  label?: string;
  otherQueries: string[];
}
