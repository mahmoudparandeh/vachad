import { Component, input, OnChanges, output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzDatePickerComponent, NzRangePickerComponent } from 'ng-zorro-antd/date-picker';
import { convertToUTC } from '../../../../core/util/general-methods';
import { DateRange } from '../../models/date-range.interface';
import { IFilter } from '../../models/filter.interface';

@Component({
  selector: 'app-datepicker-filter',
  imports: [NzRangePickerComponent, NzDatePickerComponent, FormsModule],
  templateUrl: './datepicker-filter.component.html',
})
export class DatepickerFilterComponent implements Partial<IFilter>, OnChanges {
  title = input<string>();
  ranges = input<DateRange>();
  showTime = input(true);
  selectedOptions = input<any>();
  selectedOptionsChanged = output<any>();

  currentSelectedOptions?: Date[];

  clearFilter(): void {
    this.currentSelectedOptions = undefined;
  }

  setFilter(value: Date[]): void {
    const isoDate: string[] = [];
    if (value.length === 2 && this.showTime()) {
      value[0].setSeconds(0, 0);
      value[1].setSeconds(59, 999);
    }
    value.forEach((d) => {
      if (this.showTime()) {
        isoDate.push(d.toISOString());
      } else {
        isoDate.push(convertToUTC(d).toISOString());
      }
    });
    this.selectedOptionsChanged.emit(isoDate);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      changes['selectedOptions']?.currentValue &&
      changes['selectedOptions']?.currentValue.length === 2
    ) {
      this.currentSelectedOptions = [
        new Date(changes['selectedOptions'].currentValue[0]),
        new Date(changes['selectedOptions'].currentValue[1]),
      ];
    }
  }
}
