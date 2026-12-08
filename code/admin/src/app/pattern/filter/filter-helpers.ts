import { format } from 'date-fns';
import type { FilterConfig } from './models/filter-config.interface';
import type { FilterResult } from './models/filter-result.interface';
import { FilterType } from './models/filter-type.enum';
import { arrayValue, currencyValue, dateRangeValue, FilterValue } from './models/filter-value';
import type { Option } from './models/filter.interface';

export const getKeyByValue = (options: Option[], value: FilterValue): string => options.find(option => option.value === value)?.label ?? 'N/A';
export const generateDateTextFilter = (filter?: FilterResult): string => {
  const dates = dateRangeValue(filter?.value);
  return dates?.length === 2 ? `${filter?.label} ${format(dates[0], 'dd/MM/yyyy HH:mm')} - ${format(dates[1], 'dd/MM/yyyy HH:mm')}` : '';
};
export const clearFilterItems = (filters: FilterResult[], index: number, value: FilterValue): FilterValue =>
  filters[index].type === FilterType.DatePicker || !Array.isArray(filters[index].value)
    ? undefined : arrayValue(filters[index].value).filter(item => item !== value);

export function clearFilterCurrencyItems(filters: FilterResult[], index: number, value: FilterValue, type?: string): FilterValue {
  const current = currencyValue(filters[index].value) ?? {};
  const next = { ...current };
  if (type === 'currency') next.currency = Array.isArray(current.currency) ? current.currency.filter(item => item !== value) : undefined;
  if (type === 'minAmount') next.minAmount = undefined;
  if (type === 'maxAmount') next.maxAmount = undefined;
  return next.currency === undefined && next.minAmount === undefined && next.maxAmount === undefined ? undefined : next;
}

export function buildOtherQueries(config: FilterConfig): string[] {
  if (config.type === FilterType.Currency) {
    return [config.currencyConfig?.firstQuery, config.currencyConfig?.secondQuery, config.currencyConfig?.thirdQuery].filter((query): query is string => !!query);
  }
  if (config.type === FilterType.DatePicker) {
    return [config.datepickerConfig?.firstQuery, config.datepickerConfig?.secondQuery].filter((query): query is string => !!query);
  }
  return [];
}
