import {
  ChangeDetectionStrategy,
  Component,
  input,
  OnChanges,
  output,
  SimpleChanges,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { SelectMode } from '../../models/currency-filter.type';
import { GroupOption, IFilter, Option } from '../../models/filter.interface';
import type { FilterScalar } from '../../models/filter-value';

@Component({
  selector: 'app-select-filter',
  imports: [NzSelectModule, FormsModule],
  templateUrl: './select-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectFilterComponent implements IFilter<FilterScalar | FilterScalar[]>, OnChanges {
  title = input<string>();
  options = input<Option[]>([]);
  groupOptions = input<GroupOption[]>([]);
  selectedOptions = input<FilterScalar | FilterScalar[]>();
  mode = input<SelectMode | undefined>('default');
  isGroup = input<boolean>(false);
  loading = input(false);
  notFoundContent = input('گزینه‌ای یافت نشد');
  selectedOptionsChanged = output<FilterScalar | FilterScalar[] | undefined>();
  value?: FilterScalar | FilterScalar[];

  clearFilter() {
    this.value = undefined;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedOptions']) {
      this.value = changes['selectedOptions'].currentValue;
    }
  }

  setFilter(value: FilterScalar | FilterScalar[]): void {
    this.value = value;
    this.selectedOptionsChanged.emit(this.value);
  }
}
