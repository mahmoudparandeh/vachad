import { ComponentFixture, TestBed } from '@angular/core/testing';
const spyOn = vi.spyOn;

import { CurrencyFilterComponent } from './currency-filter.component';
import { SimpleChanges } from '@angular/core';

describe('CurrencyFilterComponent', () => {
  let component: CurrencyFilterComponent;
  let fixture: ComponentFixture<CurrencyFilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CurrencyFilterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CurrencyFilterComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
  it('should have default options input as an empty array', () => {
    expect(component.options()).toEqual([]);
  });

  it('should have selectedOptions undefined initially', () => {
    expect(component.currentSelectedOptions).toBeUndefined();
  });

  it('should clear selectedOptions when clearFilter is called', () => {
    component.currentSelectedOptions = {
      currency: 'GBP',
      minAmount: component.minAmount,
      maxAmount: component.maxAmount,
    };
    component.clearFilter();
    expect(component.currentSelectedOptions).toBeUndefined();
  });

  it('should set selectedOptions and emit selectedOptionsChanged event when setFilter is called', () => {
    spyOn(component.selectedOptionsChanged, 'emit');
    const filterValue = 'new value';
    const expectedResult = {
      currency: filterValue,
      minAmount: component.minAmount,
      maxAmount: component.maxAmount,
    };
    component.setFilter(filterValue);

    expect(component.currentSelectedOptions).toEqual(expectedResult);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith(expectedResult);
  });

  it('should set amount when max amount is bigger than min amount', () => {
    component.currency = 'GBP';
    spyOn(component.selectedOptionsChanged, 'emit');
    component.setAmount(1000, 2000);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledExactlyOnceWith({
      currency: 'GBP',
      minAmount: 1000,
      maxAmount: 2000,
    });
  });

  it('should set amount when min amount is bigger than max amount', () => {
    component.currency = 'GBP';
    spyOn(component.selectedOptionsChanged, 'emit');
    component.setAmount(2000, 1000);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledExactlyOnceWith({
      currency: 'GBP',
      minAmount: 2000,
      maxAmount: 2000,
    });
  });

  it('should build value when there is currency or min amount or max amount', () => {
    component.currentSelectedOptions = { currency: 'GBP' };
    expect(component.buildValue()).toEqual({ currency: 'GBP' });

    component.currentSelectedOptions = { currency: ['GBP'] };
    expect(component.buildValue()).toEqual({ currency: ['GBP'] });

    component.currentSelectedOptions = { minAmount: 1000 };
    expect(component.buildValue()).toEqual({ minAmount: 1000 });

    component.currentSelectedOptions = { maxAmount: 1000 };
    expect(component.buildValue()).toEqual({ maxAmount: 1000 });
  });

  it('should build value when there is not any currency and min amount and max amount', () => {
    component.currentSelectedOptions = undefined;
    expect(component.buildValue()).toEqual(undefined);
  });

  it('should set value on ngOnChange', () => {
    const change: SimpleChanges = {
      selectedOptions: {
        currentValue: { currency: ['GBP'], minAmount: 1000, maxAmount: 3000 },
        previousValue: undefined,
        firstChange: false,
        isFirstChange: () => false,
      },
    };

    component.ngOnChanges(change);

    expect(component.currency).toEqual(['GBP']);
    expect(component.minAmount).toEqual(1000);
    expect(component.maxAmount).toEqual(3000);
  });
});
