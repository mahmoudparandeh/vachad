import { Component, input, OnChanges, OnInit, output, SimpleChanges } from '@angular/core';
import { IFilter, Option } from '../../models/filter.interface';
import { NzCheckboxComponent } from 'ng-zorro-antd/checkbox';
import { FormsModule } from '@angular/forms';
import type { FilterScalar } from '../../models/filter-value';

@Component({
    selector: 'app-checkbox-filter',
    imports: [NzCheckboxComponent, FormsModule],
    templateUrl: './checkbox-filter.component.html'
})
export class CheckboxFilterComponent implements IFilter<FilterScalar[], FilterScalar>, OnInit, OnChanges {
  options = input<Option[]>([]);
  selectedOptions = input<FilterScalar[]>([]);
  hasSelectAll = input<boolean>(false);
  selectAllTitle = input<string>();
  selectedOptionsChanged = output<FilterScalar[]>();
  currentSelectedOptions: FilterScalar[] = [];
  checkedOptions: { value: FilterScalar; isChecked: boolean, disabled?: boolean }[] = [];
  isAllChecked = false;

  ngOnInit(): void {
    this.currentSelectedOptions = [...this.selectedOptions()];
    this.checkedOptions = [];
    this.options()?.forEach(option => {
      this.checkedOptions.push({
        value: option.value,
        isChecked: false,
        disabled: option.disabled
      });
    });
    this.setChecked();
  }

  initOptions(): void {
    this.checkedOptions = [];
    this.options()?.forEach(option => {
      this.checkedOptions.push({
        value: option.value,
        isChecked: false,
      });
    });
  }

  clearFilter(): void {
    this.currentSelectedOptions = [];
    this.checkedOptions = [];
    this.options()?.forEach(option => {
      this.checkedOptions.push({
        value: option.value,
        isChecked: false,
      });
    });
  }

  setFilter(value: FilterScalar): void {
    const findIndex = this.currentSelectedOptions?.findIndex(item => item === value);
    if (findIndex !== -1) {
      this.currentSelectedOptions?.splice(findIndex, 1);
    } else {
      this.currentSelectedOptions?.push(value);
    }
    this.isAllChecked = this.currentSelectedOptions?.length === this.checkedOptions.filter(o => !o.disabled).length;
    this.selectedOptionsChanged.emit(this.currentSelectedOptions);
  }

  setAllFilter($event: boolean): void {
    this.isAllChecked = $event;
    this.checkedOptions.forEach(option => {
      if (!option.disabled) {
        option.isChecked = this.isAllChecked;
      }
    });
    this.currentSelectedOptions = this.isAllChecked
      ? this.checkedOptions.filter(option => !option.disabled).map(option => option.value)
      : [];
    this.selectedOptionsChanged.emit(this.currentSelectedOptions);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedOptions']?.currentValue) {
      this.setChecked();
    }
    if (changes['options']?.currentValue) {
      this.initOptions();
    }
  }

  setChecked(): void {
    this.currentSelectedOptions?.forEach(value => {
      const index = this.checkedOptions.findIndex(ch => ch.value === value);
      if (index !== -1 && !this.checkedOptions[index].disabled) {
        this.checkedOptions[index].isChecked = true;
      }
    });
    this.isAllChecked = this.currentSelectedOptions?.length === this.checkedOptions.filter(o => !o.disabled).length;
  }
}
