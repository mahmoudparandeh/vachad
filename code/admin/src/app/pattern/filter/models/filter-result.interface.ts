import { Option } from './filter.interface';
import { FilterType } from './filter-type.enum';
import type { FilterValue } from './filter-value';

export interface FilterResult {
  query: string;
  value: FilterValue;
  type: FilterType;
  options?: Option[];
  label?: string;
  otherQueries: string[];
}
