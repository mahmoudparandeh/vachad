import { Component, input, OnInit, output } from '@angular/core';
import { NzRadioComponent, NzRadioGroupComponent } from 'ng-zorro-antd/radio';
import { IFilter, Option } from '../../models/filter.interface';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-radio-filter',
    imports: [NzRadioGroupComponent, FormsModule, NzRadioComponent],
    templateUrl: './radio-filter.component.html'
})
export class RadioFilterComponent implements IFilter, OnInit {
  options = input<Option[]>([]);
  selectedOptions = input<any>();
  selectedOptionsChanged = output<any>();

  currentSelectedOptions?: any;

  ngOnInit(): void {
    this.currentSelectedOptions = this.selectedOptions();
  }

  clearFilter(): void {
    this.currentSelectedOptions = undefined;
  }

  setFilter(value: any): void {
    this.currentSelectedOptions = value;
    this.selectedOptionsChanged.emit(this.currentSelectedOptions);
  }
}
