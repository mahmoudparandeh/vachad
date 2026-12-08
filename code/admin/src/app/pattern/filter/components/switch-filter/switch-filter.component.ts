import { Component, input, OnChanges, output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzSwitchComponent } from 'ng-zorro-antd/switch';
import { IFilter } from '../../models/filter.interface';

@Component({
  selector: 'app-switch-filter',
  imports: [NzSwitchComponent, FormsModule],
  templateUrl: './switch-filter.component.html',
})
export class SwitchFilterComponent implements Partial<IFilter<boolean>>, OnChanges {
  text = input.required<string>();
  selectedOptions = input<boolean>();
  selectedOptionsChanged = output<boolean>();
  currentSelectedOptions?: boolean;
  clearFilter(): void {
    this.currentSelectedOptions = undefined;
  }

  setFilter(value: boolean): void {
    this.currentSelectedOptions = value;
    this.selectedOptionsChanged.emit(value);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedOptions']) {
      this.currentSelectedOptions = changes['selectedOptions'].currentValue;
    }
  }
}
