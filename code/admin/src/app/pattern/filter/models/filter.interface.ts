import { Signal } from '@angular/core';
import type { FilterScalar, FilterValue } from './filter-value';

export interface IFilter<T = FilterValue, V = T> {
  options: Signal<Option[]>;
  selectedOptions: Signal<T | undefined>;
  clearFilter?(): void;
  setFilter(value: V): void;
}

export interface Option {
  value: FilterScalar;
  label: string;
  secondaryLabel?: string;
  disabled?: boolean;
}

export interface GroupOption {
  label: string;
  options: Option[];
}
