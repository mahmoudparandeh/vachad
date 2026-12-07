import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FilterComponent } from './filter.component';
import { FilterType } from '../../models/filter-type.enum';
import { QueryList } from '@angular/core';
import { FilterConfig } from '../../models/filter-config.interface';

describe('FilterComponent', () => {
  let component: FilterComponent;
  let fixture: ComponentFixture<FilterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FilterComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(FilterComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should clear selected options and call clearFilter on the filter component', () => {
    const mockFilterComponent = { clearFilter: vi.fn() };
    component.filters = new QueryList<any>();
    component.filters.reset([mockFilterComponent]);

    fixture.componentRef.setInput('filterConfigs', [
      {
        selectedOptions: [1],
        query: 'test',
        type: FilterType.Checkbox,
        options: [],
        title: 'test',
      },
    ]);

    component.clearFilter(0);

    expect(component.filterConfigs()[0].selectedOptions).toEqual([]);
    expect(mockFilterComponent.clearFilter).toHaveBeenCalled();
  });

  it('should clear all filters and emit filterApplied and visibilityChanged', () => {
    const mockFilterComponent = { clearFilter: vi.fn() };
    component.filters = new QueryList<any>();
    component.filters.reset([mockFilterComponent, mockFilterComponent]);

    vi.spyOn(component.filterApplied, 'emit');
    vi.spyOn(component.visibilityChanged, 'emit');
    vi.spyOn(component, 'applyFilter');

    fixture.componentRef.setInput('filterConfigs', [
      {
        selectedOptions: [1],
        query: 'test1',
        type: FilterType.Checkbox,
        options: [],
        title: 'status',
      },
      { selectedOptions: 2, query: 'test2', type: FilterType.Radio, options: [], title: 'type' },
    ]);

    component.clearAllFilters();

    expect(component.filterConfigs()[0].selectedOptions).toEqual([]);
    expect(component.filterConfigs()[1].selectedOptions).toEqual(undefined);
    expect(mockFilterComponent.clearFilter).toHaveBeenCalledTimes(2);
    expect(component.applyFilter).toHaveBeenCalledWith();
    expect(component.visibilityChanged.emit).toHaveBeenCalledWith(false);
  });

  it('should apply filters and emit filterApplied and visibilityChanged', () => {
    vi.spyOn(component.filterApplied, 'emit');
    vi.spyOn(component.visibilityChanged, 'emit');

    fixture.componentRef.setInput('filterConfigs', [
      {
        selectedOptions: [1],
        query: 'test1',
        type: FilterType.Checkbox,
        options: [],
        title: 'Status',
      },
      {
        selectedOptions: [2],
        query: 'test2',
        type: FilterType.Radio,
        options: [],
        title: 'Type',
      },
    ]);

    component.applyFilter();

    expect(component.filterApplied.emit).toHaveBeenCalledWith([
      {
        label: 'Status',
        query: 'test1',
        value: [1],
        type: FilterType.Checkbox,
        options: [],
        otherQueries: [],
      },
      {
        label: 'Type',
        query: 'test2',
        value: [2],
        type: FilterType.Radio,
        options: [],
        otherQueries: [],
      },
    ]);
    expect(component.visibilityChanged.emit).toHaveBeenCalledWith(false);
  });

  it('should return true if array has values', () => {
    const config: FilterConfig = {
      selectedOptions: ['value1'],
    } as any;
    const result = component.hasValue(config);
    expect(result).toBe(true);
  });

  it('should return false if array is empty', () => {
    const config: FilterConfig = {
      selectedOptions: [],
    } as any;
    const result = component.hasValue(config);
    expect(result).toBe(false);
  });

  it('should return true if value is truthy', () => {
    const config: FilterConfig = {
      selectedOptions: 'someValue',
    } as any;
    const result = component.hasValue(config);
    expect(result).toBe(true);
  });

  it('should return false if value is falsy', () => {
    const config: FilterConfig = {
      selectedOptions: '',
    } as any;
    const result = component.hasValue(config);
    expect(result).toBe(false);
  });

  it('should treat false as a selected switch value', () => {
    const config: FilterConfig = {
      title: 'Enabled',
      query: 'enabled',
      type: FilterType.Switch,
      options: undefined,
      selectedOptions: false,
    };

    expect(component.hasValue(config)).toBe(true);
  });

  it('should pass a false switch value through unchanged when applying filters', () => {
    vi.spyOn(component.filterApplied, 'emit');
    vi.spyOn(component.visibilityChanged, 'emit');
    const config: FilterConfig = {
      title: 'Enabled',
      query: 'enabled',
      type: FilterType.Switch,
      options: undefined,
      selectedOptions: false,
    };
    fixture.componentRef.setInput('filterConfigs', [config]);

    component.applyFilter();

    expect(component.filterApplied.emit).toHaveBeenCalledWith([
      {
        label: 'Enabled',
        query: 'enabled',
        value: false,
        type: FilterType.Switch,
        options: undefined,
        otherQueries: [],
      },
    ]);
  });

  it('should return false if value is falsy in currency', () => {
    const config: FilterConfig = {
      type: FilterType.Currency,
      selectedOptions: { currency: [] },
    } as any;
    const result = component.hasValue(config);
    expect(result).toBe(false);
  });

  it('should return true if value is true in currency', () => {
    const config: FilterConfig = {
      type: FilterType.Currency,
      selectedOptions: { currency: 'GBP' },
    } as any;
    const result = component.hasValue(config);
    expect(result).toBe(true);
  });

  it('should return true if value is true in currency when list', () => {
    const config: FilterConfig = {
      type: FilterType.Currency,
      selectedOptions: { currency: ['GBP'] },
    } as any;
    const result = component.hasValue(config);
    expect(result).toBe(true);
  });

  it('should return true if value is true in currency with amount in', () => {
    const config: FilterConfig = {
      type: FilterType.Currency,
      selectedOptions: { currency: undefined, minAmount: 1000 },
    } as any;
    const result = component.hasValue(config);
    expect(result).toBe(true);
  });

  it('should return true if value is true in currency with amount out', () => {
    const config: FilterConfig = {
      type: FilterType.Currency,
      selectedOptions: { currency: undefined, maxAmount: 1000 },
    } as any;
    const result = component.hasValue(config);
    expect(result).toBe(true);
  });
});
