import { ComponentFixture, TestBed } from '@angular/core/testing';
const spyOn = vi.spyOn;

import { SelectFilterComponent } from './select-filter.component';
import { SimpleChanges } from '@angular/core';

describe('SelectFilterComponent', () => {
  let component: SelectFilterComponent;
  let fixture: ComponentFixture<SelectFilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SelectFilterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SelectFilterComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should clear value', () => {
    component.clearFilter();
    expect(component.value).toBeUndefined();
  });

  it('should set filters', () => {
    spyOn(component.selectedOptionsChanged, 'emit');
    component.setFilter(['GBP']);
    expect(component.value).toEqual(['GBP']);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledExactlyOnceWith(['GBP']);
  });

  it('should handle ngOnChanges', () => {
    const simpleChange: SimpleChanges = {
      selectedOptions: {
        currentValue: ['GBP', 'USD'],
        previousValue: [],
        firstChange: false,
        isFirstChange: () => false,
      },
    };

    component.ngOnChanges(simpleChange);
    expect(component.value).toEqual(['GBP', 'USD']);
  });
});
