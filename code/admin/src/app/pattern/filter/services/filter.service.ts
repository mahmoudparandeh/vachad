import { inject, Injectable, signal } from '@angular/core';
import { ActivatedRoute, Params } from '@angular/router';
import { DEFAULT_TABLE_CONFIG } from '../../../core/model/deafult-values';
import {
  buildOtherQueries,
  clearFilterCurrencyItems,
  clearFilterItems,
  generateDateTextFilter,
  getKeyByValue,
} from '../filter-helpers';
import { arrayValue, currencyValue, dateRangeValue, FilterScalar, FilterValue } from '../models/filter-value';
import { FilterConfig } from '../models/filter-config.interface';
import { FilterResult } from '../models/filter-result.interface';
import { FilterType } from '../models/filter-type.enum';
import { Option } from '../models/filter.interface';

@Injectable({
  providedIn: 'root',
})
export class FilterService {
  filterResults = signal<FilterResult[]>([]);
  filteredCount = signal<number>(0);
  showSelectedFilters = signal<boolean>(false);

  private readonly activatedRoute = inject(ActivatedRoute);
  pageSize = this.activatedRoute.snapshot.queryParams['pageSize'] ?? DEFAULT_TABLE_CONFIG.pageSize!;
  pageNumber =
    this.activatedRoute.snapshot.queryParams['pageNumber'] ?? DEFAULT_TABLE_CONFIG.pageIndex!;

  setFilters(filters: FilterResult[]): void {
    this.filterResults.set(filters);
  }

  setShowSelectedFilters(): void {
    this.showSelectedFilters.set(!this.showSelectedFilters());
  }

  deepCopyFilter(): void {
    this.filterResults.update((filters) => {
      return [...filters];
    });
  }

  onClose(filter: FilterResult, value: FilterValue, type?: string): void {
    const index = this.filterResults().findIndex((f) => f.query === filter.query);
    if (index !== -1) {
      this.filterResults.update((filters) => {
        const updatedFilters = [...filters];
        updatedFilters[index] = {
          ...updatedFilters[index],
          value:
            filter.type !== FilterType.Currency
              ? clearFilterItems(updatedFilters, index, value)
              : clearFilterCurrencyItems(updatedFilters, index, value, type),
        };
        return updatedFilters;
      });
      this.calculateFilterCount();
    }
  }

  clearFilters(): void {
    this.pageSize = DEFAULT_TABLE_CONFIG.pageSize!;
    this.pageNumber = DEFAULT_TABLE_CONFIG.pageIndex!;
    this.filterResults.update((filters) => {
      const updatedFilters = [...filters];

      updatedFilters.forEach((f) => {
        f.value = Array.isArray(f.value) ? [] : undefined;
      });
      return updatedFilters;
    });
    this.calculateFilterCount();
  }

  calculateFilterCount(): void {
    this.filteredCount.set(
      this.filterResults().reduce((sum, item) => {
        let length = 0;
        if (Array.isArray(item.value)) {
          if (item.type === FilterType.DatePicker && item.value.length) {
            length = 1;
          } else {
            length = item.value.length;
          }
        } else if (item.value && item.type === FilterType.Currency) {
          length = this.calculateCurrencyCount(item);
        } else if (
          item.value ||
          ((item.type === FilterType.Switch || item.type === FilterType.Select) &&
            item.value === false)
        ) {
          length = 1;
        }
        return sum + length;
      }, 0),
    );
    if (this.filteredCount() === 0) {
      this.showSelectedFilters.set(false);
    } else {
      this.showSelectedFilters.set(true);
    }
  }

  calculateCurrencyCount(item: FilterResult): number {
    const value = currencyValue(item.value);
    if (value?.currency) {
      let count = Array.isArray(value.currency) ? value.currency.length : 1;
      if (value.minAmount || value.maxAmount) {
        count = 1;
      }
      return count;
    } else {
      return 1;
    }
  }

  buildFiltersText(): string {
    const texts: string[] = [];
    this.filterResults().forEach((filter) => {
      if (filter.type !== FilterType.DatePicker && filter.type !== FilterType.Currency) {
        if (Array.isArray(filter.value)) {
          filter.value.forEach((value) => {
            texts.push(getKeyByValue(filter.options!, value));
          });
        } else if (
          (filter.type === FilterType.Switch || filter.type === FilterType.Select) &&
          typeof filter.value === 'boolean'
        ) {
          texts.push(filter.label ?? '');
        } else if (filter.value) {
          texts.push(getKeyByValue(filter.options!, filter.value));
        }
      } else if (filter.type === FilterType.Currency) {
        const text = this.buildCurrencyText(filter);
        if (text) {
          texts.push(text);
        }
      } else if (filter.type === FilterType.DatePicker) {
        const text = generateDateTextFilter(filter);
        if (text) {
          texts.push(text);
        }
      }
    });
    return texts.join(' - ');
  }

  buildCurrencyText(filter: FilterResult): string {
    const value = currencyValue(filter.value);
    let text = '';
    if (value?.currency) {
      text += filter.label + ' - Currency: ' + value.currency + ' ';
    }
    if (value?.minAmount) {
      text += filter.label + ' - Min Amount: ' + value.minAmount + ' ';
    }
    if (value?.maxAmount) {
      text += filter.label + ' - max Amount: ' + value.maxAmount + ' ';
    }
    return text.trim();
  }

  buildFiltersFromConfig(filterConfigs: FilterConfig[]): void {
    this.filterResults.set([]);
    filterConfigs.forEach((config: FilterConfig) => {
      const otherQueries = buildOtherQueries(config);
      this.filterResults().push({
        label: config.title,
        query: config.query,
        value: config.selectedOptions,
        type: config.type,
        options: config.options,
        otherQueries,
      });
    });
  }

  setOptions(query: string, options: Option[]): void {
    this.filterResults.update((filters) => {
      filters.forEach((filter) => {
        if (filter.query === query) {
          filter.options = options;
        }
      });
      return filters;
    });
  }

  buildFilterFromQueryParam(filterConfigs: FilterConfig[]): boolean {
    this.buildFiltersFromConfig(filterConfigs);
    const queryParams = this.activatedRoute.snapshot.queryParams;
    if (queryParams) {
      this.setPageParameters(queryParams);
      Object.keys(queryParams).forEach((key: string) => {
        const values = queryParams[key];
        const index = this.filterResults().findIndex(
          (f) => f.query === key || f.otherQueries.includes(key),
        );
        if (index !== -1) {
          const data = this.cleanUpValues(values, this.filterResults()[index].type);
          this.filterResults.update((filters) => {
            if (filters[index].type === FilterType.Currency) {
              this.handleCurrencyFilter(filterConfigs[index], filters[index], data, key);
            } else if (filters[index].type === FilterType.DatePicker) {
              this.handleDatePickerFilter(filterConfigs[index], filters[index], data, key);
            } else {
              filters[index].value = data;
            }
            return filters;
          });
        }
      });
    }
    this.calculateFilterCount();
    return this.hasQuery();
  }

  setPageParameters(queryParams: Params): void {
    this.pageNumber = queryParams['pageNumber']
      ? +queryParams['pageNumber']
      : DEFAULT_TABLE_CONFIG.pageIndex;
    this.pageSize = queryParams['pageSize']
      ? +queryParams['pageSize']
      : DEFAULT_TABLE_CONFIG.pageSize;
  }
  handleCurrencyFilter(
    filterConfig: FilterConfig,
    filter: FilterResult,
     data: FilterValue,
    key: string,
  ): void {
    const currencyConfig = filterConfig.currencyConfig;
    if (currencyConfig) {
      if (currencyConfig?.firstQuery === key) {
        filter.value = {
          ...currencyValue(filter.value),
          currency: currencyConfig.mode === 'multiple' ? arrayValue(data) : arrayValue(data)[0],
        };
      }
      if (currencyConfig?.secondQuery === key) {
        filter.value = { ...currencyValue(filter.value), minAmount: Number(arrayValue(data)[0]) };
      }
      if (currencyConfig?.thirdQuery === key) {
        filter.value = { ...currencyValue(filter.value), maxAmount: Number(arrayValue(data)[0]) };
      }
    }
  }
  handleDatePickerFilter(
    filterConfig: FilterConfig,
    filter: FilterResult,
     data: FilterValue,
    key: string,
  ): void {
    const datepickerConfig = filterConfig.datepickerConfig;
    const values = dateRangeValue(filter.value) ?? [];
    if (values.length === 2) {
      return;
    }
    filter.value = values;
    if (!(typeof data === 'string' || data instanceof Date)) return;
    if (datepickerConfig) {
      if (datepickerConfig.firstQuery === key) {
        if (values.length === 1) {
          filter.value = [data, ...values];
        } else {
          values.push(data);
        }
      } else if (datepickerConfig.secondQuery === key) {
        values.push(data);
      }
    }
  }
  cleanUpValues(values: FilterScalar | FilterScalar[], type: FilterType): FilterValue {
    if (type === FilterType.DatePicker) {
      return values;
    }
    if (Array.isArray(values)) {
      return values.map(value => {
        return isNaN(Number(value)) ? value : Number(value);
      });
    } else if (values === 'true' || values === 'false') {
      return this.cleanUpBooleanValue(values, type);
    } else if (isNaN(Number(values))) {
      return [values];
    } else {
      return [Number(values)];
    }
  }

  cleanUpBooleanValue(values: FilterScalar, type: FilterType): FilterValue {
    if (type === FilterType.Checkbox) {
      return values === 'true' ? [1] : [2];
    } else if (type === FilterType.Radio) {
      return values === 'true' ? 1 : 2;
    } else if (type === FilterType.Switch) {
      return values === 'true' ? true : values === 'false' ? false : undefined;
    } else {
      return undefined;
    }
  }

  hasQuery(): boolean {
    return (
      this.filterResults().length > 0 ||
      (this.pageNumber && this.pageNumber !== DEFAULT_TABLE_CONFIG.pageIndex) ||
      (this.pageSize && this.pageSize !== DEFAULT_TABLE_CONFIG.pageSize)
    );
  }
}
