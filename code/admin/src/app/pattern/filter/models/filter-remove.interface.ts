import { FilterResult } from './filter-result.interface';

export interface FilterRemove {
  filter: FilterResult;
  value: any;
  type?: string;
}
