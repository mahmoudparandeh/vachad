import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { NzButtonComponent } from 'ng-zorro-antd/button';
import { NzCollapseComponent, NzCollapsePanelComponent } from 'ng-zorro-antd/collapse';
import { NzDrawerComponent, NzDrawerContentDirective } from 'ng-zorro-antd/drawer';
import { IsArrayPipe } from '../../../../ui/pipe/is-array.pipe';
import { ConfigStore } from '../../../../core/store/config.store';
import { buildOtherQueries } from '../../filter-helpers';
import { arrayValue, booleanValue, currencyValue, dateRangeValue, scalarValue, textValue } from '../../models/filter-value';
import { IconComponent } from '../../../../ui/icon/icon.component';
import { FilterConfig } from '../../models/filter-config.interface';
import { FilterResult } from '../../models/filter-result.interface';
import { FilterType } from '../../models/filter-type.enum';
import { CheckboxFilterComponent } from '../checkbox-filter/checkbox-filter.component';
import { CurrencyFilterComponent } from '../currency-filter/currency-filter.component';
import { DatepickerFilterComponent } from '../datepicker-filter/datepicker-filter.component';
import { RadioFilterComponent } from '../radio-filter/radio-filter.component';
import { SelectFilterComponent } from '../select-filter/select-filter.component';
import { SwitchFilterComponent } from '../switch-filter/switch-filter.component';
import { TextFilter } from '../text-filter/text-filter';

@Component({
  selector: 'app-filter',
  imports: [
    NzDrawerComponent,
    NzButtonComponent,
    NzCollapseComponent,
    NzCollapsePanelComponent,
    NzDrawerContentDirective,
    CheckboxFilterComponent,
    RadioFilterComponent,
    IsArrayPipe,
    DatepickerFilterComponent,
    CurrencyFilterComponent,
    SwitchFilterComponent,
    SelectFilterComponent,
    TextFilter,
    IconComponent,
  ],
  templateUrl: './filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterComponent {
  @ViewChildren('filter') filters!: QueryList<{ clearFilter(): void }>;
  filterConfigs = input<FilterConfig[]>([]);
  visible = input<boolean>(false);
  visibilityChanged = output<boolean>();
  filterApplied = output<FilterResult[]>();
  protected readonly FilterType = FilterType;
  protected readonly Array = Array;
  protected readonly arrayValue = arrayValue;
  protected readonly booleanValue = booleanValue;
  protected readonly currencyValue = currencyValue;
  protected readonly dateRangeValue = dateRangeValue;
  protected readonly scalarValue = scalarValue;
  protected readonly textValue = textValue;

  protected readonly configStore = inject(ConfigStore);

  clearFilter(index: number): void {
    this.filterConfigs()[index].selectedOptions =
      this.filterConfigs()[index].type === FilterType.Switch ||
      this.filterConfigs()[index].type === FilterType.Radio
        ? undefined
        : [];
    const filterComponent = this.filters.get(index);
    if (filterComponent) {
      filterComponent.clearFilter();
    }
  }

  clearAllFilters(): void {
    this.filters.forEach((filter) => filter?.clearFilter());
    this.filterConfigs().forEach(
      (filterConfig, index) =>
        (filterConfig.selectedOptions =
          this.filterConfigs()[index].type === FilterType.Switch ||
          this.filterConfigs()[index].type === FilterType.Radio
            ? undefined
            : []),
    );
    this.applyFilter();
    this.visibilityChanged.emit(false);
  }

  applyFilter(): void {
    const filter: FilterResult[] = [];
    this.filterConfigs().forEach((filterConfig) => {
      const otherQueries = buildOtherQueries(filterConfig);
      filter.push({
        label: filterConfig.title,
        query: filterConfig.query,
        value: filterConfig.selectedOptions,
        type: filterConfig.type,
        options: filterConfig.options,
        otherQueries,
      });
    });
    this.filterApplied.emit(filter);
    this.visibilityChanged.emit(false);
  }

  hasValue(config?: FilterConfig): boolean {
    if (config?.type === FilterType.Currency) {
      const value = currencyValue(config.selectedOptions);
      if (Array.isArray(value?.currency)) {
        return value.currency.length > 0;
      } else {
        return (
          !!value?.minAmount || value?.minAmount === 0 ||
          !!value?.maxAmount || value?.maxAmount === 0 || !!value?.currency
        );
      }
    } else if (Array.isArray(config?.selectedOptions)) {
      return config?.selectedOptions.length > 0;
    } else {
      return typeof config?.selectedOptions === 'boolean' || !!config?.selectedOptions;
    }
  }
}
