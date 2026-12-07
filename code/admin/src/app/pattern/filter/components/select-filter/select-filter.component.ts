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

@Component({
  selector: 'app-select-filter',
  imports: [NzSelectModule, FormsModule],
  templateUrl: './select-filter.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectFilterComponent implements IFilter, OnChanges {
  title = input<string>();
  options = input<Option[]>([]);
  groupOptions = input<GroupOption[]>([]);
  selectedOptions = input<any>();
  mode = input<SelectMode | undefined>('default');
  isGroup = input<boolean>(false);
  loading = input(false);
  notFoundContent = input('گزینه‌ای یافت نشد');
  selectedOptionsChanged = output<any>();
  value?: any;

  clearFilter() {
    this.value = undefined;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedOptions']) {
      this.value = changes['selectedOptions'].currentValue;
    }
  }

  setFilter(value: any): void {
    this.value = value;
    this.selectedOptionsChanged.emit(this.value);
  }
}
