import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SwitchFilterComponent } from './switch-filter.component';

describe('SwitchFilterComponent', () => {
  let component: SwitchFilterComponent;
  let fixture: ComponentFixture<SwitchFilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SwitchFilterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SwitchFilterComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('text', '');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have selectedOptions undefined initially', () => {
    expect(component.currentSelectedOptions).toBeUndefined();
  });

  it('should clear selectedOptions when clearFilter is called', () => {
    component.currentSelectedOptions = true;
    component.clearFilter();
    expect(component.currentSelectedOptions).toBeUndefined();
  });

  it('should set selectedOptions and emit selectedOptionsChanged event when setFilter is called', () => {
    vi.spyOn(component.selectedOptionsChanged, 'emit');
    const filterValue = true;

    component.setFilter(filterValue);

    expect(component.currentSelectedOptions).toBe(filterValue);
    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith(filterValue);
  });

  it('should handle onChange and set current select option', () => {
    const changes = {
      selectedOptions: {
        currentValue: true,
        previousValue: [],
        firstChange: true,
        isFirstChange: () => true,
      },
    };
    component.ngOnChanges(changes);
    expect(component.currentSelectedOptions).toBe(true);
  });

  it('should apply false when the selected option changes to false', () => {
    fixture.componentRef.setInput('selectedOptions', false);
    fixture.detectChanges();

    expect(component.currentSelectedOptions).toBe(false);
  });

  it('should emit false when the switch is turned off', () => {
    vi.spyOn(component.selectedOptionsChanged, 'emit');

    component.setFilter(false);

    expect(component.selectedOptionsChanged.emit).toHaveBeenCalledWith(false);
  });
});
