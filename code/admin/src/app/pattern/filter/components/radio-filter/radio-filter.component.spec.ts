import { ComponentFixture, TestBed } from '@angular/core/testing';
const spyOn = vi.spyOn;

import { RadioFilterComponent } from './radio-filter.component';

describe('RadioFilterComponent', () => {
  let component: RadioFilterComponent;
  let fixture: ComponentFixture<RadioFilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RadioFilterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RadioFilterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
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
    fixture.componentRef.setInput('selectedOptions', 'some value');
    component.clearFilter();
    expect(component.currentSelectedOptions).toBeUndefined();
  });

  it('should set selectedOptions and emit selectedOptionsChanged event when setFilter is called', () => {
    spyOn(component.selectedOptionsChanged, 'emit');
    const filterValue = 'new value';

    component.setFilter(filterValue);

    expect(component.currentSelectedOptions).toBe(filterValue);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith(filterValue);
  });
});
