import { Component, input, OnChanges, output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzInputDirective } from 'ng-zorro-antd/input';
import { IFilter } from '../../models/filter.interface';

@Component({
  imports: [NzInputDirective, FormsModule],
  selector: 'app-text-filter',
  templateUrl: './text-filter.html',
})
export class TextFilter implements Partial<IFilter<string>>, OnChanges {
  text = input.required<string>();
  selectedOptions = input<string>();
  selectedOptionsChanged = output<string>();
  currentSelectedOptions?: string;
  clearFilter(): void {
    this.currentSelectedOptions = undefined;
  }

  setFilter(value: string): void {
    this.currentSelectedOptions = value;
    this.selectedOptionsChanged.emit(value);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedOptions']?.currentValue) {
      this.currentSelectedOptions = changes['selectedOptions'].currentValue;
    }
  }
}
