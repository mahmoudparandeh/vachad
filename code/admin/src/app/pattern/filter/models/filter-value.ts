import type { CurrencyFilterValue } from './currency-value';

export type FilterScalar = string | number | boolean;
export type FilterValue = FilterScalar | Date | Array<FilterScalar | Date> | CurrencyFilterValue | null | undefined;
const EMPTY_VALUES: FilterScalar[] = [];

export function currencyValue(value: FilterValue): CurrencyFilterValue | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date) ? value : undefined;
}
export function arrayValue(value: FilterValue): FilterScalar[] {
  return Array.isArray(value) && value.every((item): item is FilterScalar => !(item instanceof Date)) ? value : EMPTY_VALUES;
}
export function scalarValue(value: FilterValue): FilterScalar | undefined {
  return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : undefined;
}
export function textValue(value: FilterValue): string | undefined {
  return typeof value === 'string' ? value : undefined;
}
export function booleanValue(value: FilterValue): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}
export function dateRangeValue(value: FilterValue): Array<string | Date> | undefined {
  return Array.isArray(value) && value.every(item => typeof item === 'string' || item instanceof Date) ? value : undefined;
}
