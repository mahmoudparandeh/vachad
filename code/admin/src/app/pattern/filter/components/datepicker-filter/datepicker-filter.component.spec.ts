import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DatepickerFilterComponent } from './datepicker-filter.component';
import { convertToUTC } from '../../../../core/util/general-methods';
const spyOn = vi.spyOn;
import { SimpleChanges } from '@angular/core';

describe('DatepickerFilterComponent', () => {
  let component: DatepickerFilterComponent;
  let fixture: ComponentFixture<DatepickerFilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DatepickerFilterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DatepickerFilterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have selectedOptions as undefined by default', () => {
    expect(component.currentSelectedOptions).toBeUndefined();
  });

  it('should clear selectedOptions when clearFilter is called', () => {
    component.currentSelectedOptions = [new Date(), new Date()]; // Set an initial value
    component.clearFilter();

    expect(component.currentSelectedOptions).toBeUndefined();
  });

  it('should emit selectedOptionsChanged when setFilter is called and showTime is true', () => {
    spyOn(component.selectedOptionsChanged, 'emit');
    const dateRange = [new Date('2023-09-01 08:10:20'), new Date('2023-09-15 12:15:30')];
    const dateRangeIso: string[] = [
      new Date('2023-09-01 08:10:00').toISOString(),
      new Date('2023-09-15 12:15:59.999').toISOString(),
    ];
    component.setFilter(dateRange);

    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith(dateRangeIso);
  });
  it('should emit selectedOptionsChanged when setFilter is called and showTime is false', () => {
    fixture.componentRef.setInput('showTime', false);
    spyOn(component.selectedOptionsChanged, 'emit');
    const dateRange = [new Date('2023-09-01'), new Date('2023-09-15')];
    const dateRangeIso: string[] = [
      convertToUTC(dateRange[0]).toISOString(),
      convertToUTC(dateRange[1]).toISOString(),
    ];
    component.setFilter(dateRange);

    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith(dateRangeIso);
  });

  it('should handle ngOnChanges', () => {
    const simpleChange: SimpleChanges = {
      selectedOptions: {
        currentValue: ['2024-11-13T10:00:00.000Z', '2024-11-16T10:00:00.000Z'],
        previousValue: [],
        firstChange: false,
        isFirstChange: () => false,
      },
    };

    component.ngOnChanges(simpleChange);
    expect(component.currentSelectedOptions).toEqual([
      new Date('2024-11-13T10:00:00.000Z'),
      new Date('2024-11-16T10:00:00.000Z'),
    ]);
  });
});
