import { Component, input, OnInit, output } from '@angular/core';
import { NzRadioComponent, NzRadioGroupComponent } from 'ng-zorro-antd/radio';
import { IFilter, Option } from '../../models/filter.interface';
import { FormsModule } from '@angular/forms';
import type { FilterScalar } from '../../models/filter-value';

@Component({
    selector: 'app-radio-filter',
    imports: [NzRadioGroupComponent, FormsModule, NzRadioComponent],
    templateUrl: './radio-filter.component.html'
})
export class RadioFilterComponent implements IFilter<FilterScalar>, OnInit {
  options = input<Option[]>([]);
  selectedOptions = input<FilterScalar>();
  selectedOptionsChanged = output<FilterScalar>();

  currentSelectedOptions?: FilterScalar;

  ngOnInit(): void {
    this.currentSelectedOptions = this.selectedOptions();
  }

  clearFilter(): void {
    this.currentSelectedOptions = undefined;
  }

  setFilter(value: FilterScalar): void {
    this.currentSelectedOptions = value;
    this.selectedOptionsChanged.emit(this.currentSelectedOptions);
  }
}
