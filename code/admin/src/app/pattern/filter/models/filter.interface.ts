import { InputSignal } from '@angular/core';

export interface IFilter {
  options: InputSignal<Option[]>;
  selectedOptions: InputSignal<any>;
  clearFilter?(): void;
  setFilter(value: any): void;
}

export interface Option {
  value: any;
  label: string;
  secondaryLabel?: string;
  disabled?: boolean;
}

export interface GroupOption {
  label: string;
  options: Option[];
}
