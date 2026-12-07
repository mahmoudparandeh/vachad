import { ComponentFixture, TestBed } from '@angular/core/testing';
const spyOn = vi.spyOn;

import { CheckboxFilterComponent } from './checkbox-filter.component';
import { SimpleChanges } from '@angular/core';

describe('CheckboxFilterComponent', () => {
  let component: CheckboxFilterComponent;
  let fixture: ComponentFixture<CheckboxFilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckboxFilterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckboxFilterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have default empty options and selectedOptions', () => {
    expect(component.options()).toEqual([]);
    expect(component.currentSelectedOptions).toEqual([]);
  });

  it('should initialize checkedOptions in ngOnInit', () => {
    fixture.componentRef.setInput('options', [
      { value: 1, label: 'option1', disabled: false },
      { value: 2, label: 'option2', disabled: false },
    ]);
    component.ngOnInit();

    expect(component.checkedOptions.length).toBe(2);
    expect(component.checkedOptions[0]).toEqual({ value: 1, isChecked: false, disabled: false });
    expect(component.checkedOptions[1]).toEqual({ value: 2, isChecked: false, disabled: false });
  });

  it('should clear selectedOptions and checkedOptions when clearFilter is called', () => {
    component.currentSelectedOptions = [1, 2];
    fixture.componentRef.setInput('options', [
      { value: 1, label: 'option1', disabled: false },
      { value: 2, label: 'option2', disabled: false },
    ]);
    component.checkedOptions = [
      { value: 1, isChecked: true, disabled: false },
      { value: 2, isChecked: true, disabled: false },
    ];

    component.clearFilter();

    expect(component.currentSelectedOptions).toEqual([]);
    expect(component.checkedOptions.length).toBe(2);
    expect(component.checkedOptions[0].isChecked).toBe(false);
    expect(component.checkedOptions[1].isChecked).toBe(false);
  });

  it('should add value to selectedOptions and emit event when setFilter is called', () => {
    spyOn(component.selectedOptionsChanged, 'emit');
    component.currentSelectedOptions = [];
    const value = 1;

    component.setFilter(value);

    expect(component.currentSelectedOptions).toContain(value);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith(
      component.currentSelectedOptions
    );
  });

  it('should remove value from selectedOptions when setFilter is called with an existing value', () => {
    spyOn(component.selectedOptionsChanged, 'emit');
    component.currentSelectedOptions = [1];
    const value = 1;

    component.setFilter(value);

    expect(component.currentSelectedOptions).not.toContain(value);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith(
      component.currentSelectedOptions
    );
  });

  it('should call setChecked when selectedOptions changes', () => {
    spyOn(component, 'setChecked');
    const changes: SimpleChanges = {
      selectedOptions: {
        currentValue: [1],
        previousValue: [],
        firstChange: false,
        isFirstChange: () => false,
      },
    };

    component.ngOnChanges(changes);
    expect(component.setChecked).toHaveBeenCalled();
  });

  it('should update checkedOptions based on selectedOptions in setChecked', () => {
    component.currentSelectedOptions = ['option1'];
    component.checkedOptions = [
      { value: 'option1', isChecked: false },
      { value: 'option2', isChecked: false },
    ];

    component.setChecked();

    expect(component.checkedOptions[0].isChecked).toBe(true);
    expect(component.checkedOptions[1].isChecked).toBe(false);
  });

  it('should select all filters if select all is checked', () => {
    fixture.componentRef.setInput('options', [
      { value: 1, label: 'option1' },
      { value: 2, label: 'option2' },
    ]);
    spyOn(component, 'setChecked');
    spyOn(component.selectedOptionsChanged, 'emit');
    component.ngOnInit();
    component.setAllFilter(true);
    expect(component.currentSelectedOptions).toEqual([1, 2]);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith([1, 2]);
  });

  it('should select all filters if select all is not checked', () => {
    fixture.componentRef.setInput('options', [
      { value: 1, label: 'option1' },
      { value: 2, label: 'option2' },
    ]);
    spyOn(component, 'setChecked');
    spyOn(component.selectedOptionsChanged, 'emit');
    component.ngOnInit();
    component.setAllFilter(false);
    expect(component.currentSelectedOptions).toEqual([]);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith([]);
  });
});
