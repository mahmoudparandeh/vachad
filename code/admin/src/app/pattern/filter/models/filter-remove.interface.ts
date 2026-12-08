import { FilterResult } from './filter-result.interface';
import type { FilterValue } from './filter-value';

export interface FilterRemove {
  filter: FilterResult;
  value: FilterValue;
  type?: string;
}
