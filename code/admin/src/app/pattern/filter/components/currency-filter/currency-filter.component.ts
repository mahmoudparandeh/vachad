import { Component, input, OnChanges, output, SimpleChanges } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { formatterNumber, parserNumber } from '../../../../core/util/general-methods';
import { SelectMode } from '../../models/currency-filter.type';
import { CurrencyFilterValue } from '../../models/currency-value';
import { IFilter, Option } from '../../models/filter.interface';
import type { FilterScalar } from '../../models/filter-value';

@Component({
  selector: 'app-currency-filter',
  imports: [NzSelectModule, FormsModule, NzInputNumberModule, ReactiveFormsModule],
  templateUrl: './currency-filter.component.html',
})
export class CurrencyFilterComponent implements IFilter<CurrencyFilterValue, FilterScalar | FilterScalar[]>, OnChanges {
  title = input<string>();
  description = input<string>('');
  options = input<Option[]>([]);
  selectedOptions = input<CurrencyFilterValue | undefined>();
  mode = input<SelectMode | undefined>('default');
  showCurrency = input<boolean>();
  hasMinMax = input<boolean>();
  selectedOptionsChanged = output<CurrencyFilterValue | undefined>();

  currentSelectedOptions: CurrencyFilterValue | undefined;
  minAmount?: number;
  maxAmount?: number;
  currency?: FilterScalar[] | FilterScalar;

  protected readonly formatterNumber = formatterNumber;
  protected readonly parserNumber = parserNumber;
  clearFilter(): void {
    this.currentSelectedOptions = undefined;
  }

  setFilter(value: FilterScalar | FilterScalar[]): void {
    this.currentSelectedOptions = {
      currency: value,
      minAmount: this.minAmount,
      maxAmount: this.maxAmount,
    };
    this.selectedOptionsChanged.emit(this.buildValue());
  }

  setAmount(minAmount: number | undefined, maxAmount: number | undefined): void {
    this.minAmount = minAmount;
    this.maxAmount = maxAmount;
    if (this.minAmount! > this.maxAmount!) {
      this.maxAmount = this.minAmount;
    }
    this.currentSelectedOptions = {
      currency: this.currency,
      minAmount: this.minAmount,
      maxAmount: this.maxAmount,
    };
    this.selectedOptionsChanged.emit(this.buildValue());
  }

  buildValue(): CurrencyFilterValue | undefined {
    if (
      Array.isArray(this.currentSelectedOptions?.currency)
        ? this.currentSelectedOptions?.currency?.length
        : this.currentSelectedOptions?.currency ||
          this.currentSelectedOptions?.maxAmount ||
          this.currentSelectedOptions?.maxAmount === 0 ||
          this.currentSelectedOptions?.minAmount ||
          this.currentSelectedOptions?.minAmount === 0
    ) {
      return this.currentSelectedOptions;
    } else {
      return undefined;
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['selectedOptions']?.currentValue) {
      this.currency = changes['selectedOptions']?.currentValue.currency;
      this.minAmount = changes['selectedOptions']?.currentValue.minAmount;
      this.maxAmount = changes['selectedOptions']?.currentValue.maxAmount;
    } else {
      this.currency = undefined;
      this.minAmount = undefined;
      this.maxAmount = undefined;
    }
  }
}
