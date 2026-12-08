import { SelectMode } from './currency-filter.type';
import { DateRange } from './date-range.interface';
import { FilterType } from './filter-type.enum';
import { GroupOption, Option } from './filter.interface';
import type { FilterValue } from './filter-value';

export interface FilterConfig {
  title: string;
  query: string;
  type: FilterType;
  options: Option[] | undefined;
  currencyConfig?: {
    mode: SelectMode;
    showCurrency: boolean;
    hasMinMax: boolean;
    description?: string;
    firstQuery?: string;
    secondQuery?: string;
    thirdQuery?: string;
  };
  checkboxConfig?: {
    hasSelectAll?: boolean;
    selectAllTitle?: string;
    isBoolean?: boolean;
  };
  switchConfig?: {
    label: string;
  };
  textConfig?: {
    label: string;
  };
  selectConfig?: {
    mode: SelectMode;
    title?: string;
    isGroup?: boolean;
    groupOptions?: GroupOption[];
    loading?: boolean;
    notFoundContent?: string;
  };
  datepickerConfig?: {
    title?: string;
    ranges?: DateRange;
    firstQuery: string;
    secondQuery: string;
    showTime?: boolean;
  };
  selectedOptions: FilterValue;
}
