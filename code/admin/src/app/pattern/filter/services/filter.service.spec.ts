import { TestBed } from '@angular/core/testing';

import { ActivatedRoute, Params } from '@angular/router';
import { DEFAULT_TABLE_CONFIG } from '../../../core/model/deafult-values';
import { FilterConfig } from '../models/filter-config.interface';
import { FilterResult } from '../models/filter-result.interface';
import { FilterType } from '../models/filter-type.enum';
import { Option } from '../models/filter.interface';
import { FilterService } from './filter.service';

describe('FilterService', () => {
  let service: FilterService;
  let activatedRouteSpy: ActivatedRoute;
  let filterConfig: FilterConfig;
  let filter: FilterResult;
  let data: any;
  let key: string;
  beforeEach(() => {
    filterConfig = {
      title: 'Test Filter',
      query: 'testFilter',
      type: FilterType.Currency,
      options: [
        { value: 1, label: 'GBP' },
        { value: 2, label: 'EUR' },
      ],
      selectedOptions: undefined,
      currencyConfig: {
        mode: 'default',
        showCurrency: true,
        hasMinMax: false,
        firstQuery: 'first',
        secondQuery: 'second',
        thirdQuery: 'third',
      },
    };
    filter = { otherQueries: [], query: '', type: FilterType.Currency, value: undefined };
    activatedRouteSpy = {
      snapshot: {
        queryParams: {
          pageSize: 10,
          pageNumber: 1,
          types: [1, 2],
          status: '1',
        },
      },
    } as unknown as ActivatedRoute;
    TestBed.configureTestingModule({
      providers: [{ provide: ActivatedRoute, useValue: activatedRouteSpy }],
    });
    service = TestBed.inject(FilterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should set filterResults when setFilters is called', () => {
    const filters: FilterResult[] = [
      { query: 'filter1', value: 'value1', type: FilterType.Radio, options: [], otherQueries: [] },
      {
        query: 'filter2',
        value: 'value2',
        type: FilterType.Checkbox,
        options: [],
        otherQueries: [],
      },
    ];

    service.setFilters(filters);

    expect(service.filterResults()).toEqual(filters);
  });

  it('should toggle showSelectedFilters when setShowSelectedFilters is called', () => {
    service.setShowSelectedFilters();
    expect(service.showSelectedFilters()).toBe(true);

    service.setShowSelectedFilters();
    expect(service.showSelectedFilters()).toBe(false);
  });

  it('should deep copy filterResults when deepCopyFilter is called', () => {
    const filters: FilterResult[] = [
      { query: 'filter1', value: 'value1', type: FilterType.Radio, options: [], otherQueries: [] },
    ];

    service.setFilters(filters);
    service.deepCopyFilter();

    const copiedFilters = service.filterResults();
    expect(copiedFilters).toEqual(filters);
    expect(copiedFilters).not.toBe(filters);
  });

  it('should update the filter value and call calculateFilterCount in onClose()', () => {
    vi.spyOn(service, 'calculateFilterCount');
    const filters: FilterResult[] = [
      {
        query: 'filter1',
        value: ['option1'],
        type: FilterType.Checkbox,
        options: [],
        otherQueries: [],
      },
    ];

    service.setFilters(filters);

    service.onClose(filters[0], 'option1');

    const updatedFilters = service.filterResults();
    expect(updatedFilters[0].value).toEqual([]);
    expect(service.calculateFilterCount).toHaveBeenCalled();
  });

  it('should update the filter value and call calculateFilterCount in onClose() with CurrencyFilter', () => {
    vi.spyOn(service, 'calculateFilterCount');
    const filters: FilterResult[] = [
      {
        label: 'Test Filter',
        query: 'testFilter',
        type: FilterType.Currency,
        options: [
          { value: 1, label: 'GBP' },
          { value: 2, label: 'EUR' },
        ],
        value: [1],
        otherQueries: [],
      },
    ];

    service.setFilters(filters);

    service.onClose(filters[0], 1);

    const updatedFilters = service.filterResults();
    expect(updatedFilters[0].value).toBeUndefined();
    expect(service.calculateFilterCount).toHaveBeenCalled();
  });

  it('should clear all filter values and call calculateFilterCount', () => {
    vi.spyOn(service, 'calculateFilterCount');
    const filters: FilterResult[] = [
      {
        query: 'filter1',
        value: ['option1'],
        type: FilterType.Currency,
        options: [],
        otherQueries: [],
      },
      { query: 'filter2', value: 'value2', type: FilterType.Radio, options: [], otherQueries: [] },
    ];

    service.setFilters(filters);
    service.clearFilters();

    const updatedFilters = service.filterResults();
    expect(updatedFilters[0].value).toEqual([]);
    expect(updatedFilters[1].value).toBeUndefined();
    expect(service.calculateFilterCount).toHaveBeenCalled();
  });

  it('should correctly calculate filteredCount', () => {
    const filters: FilterResult[] = [
      {
        query: 'filter1',
        value: ['option1'],
        type: FilterType.Checkbox,
        options: [],
        otherQueries: [],
      },
      { query: 'filter2', value: [], type: FilterType.DatePicker, options: [], otherQueries: [] },
      { query: 'filter3', value: 'value3', type: FilterType.Radio, options: [], otherQueries: [] },
    ];

    service.setFilters(filters);
    service.calculateFilterCount();

    expect(service.filteredCount()).toBe(2);
  });

  it('should count false as an active switch filter', () => {
    service.setFilters([
      {
        label: 'Enabled',
        query: 'enabled',
        type: FilterType.Switch,
        value: false,
        options: [],
        otherQueries: [],
      },
    ]);

    service.calculateFilterCount();

    expect(service.filteredCount()).toBe(1);
    expect(service.showSelectedFilters()).toBe(true);
  });

  it('should count true as an active switch filter', () => {
    service.setFilters([
      {
        label: 'Enabled',
        query: 'enabled',
        type: FilterType.Switch,
        value: true,
        options: [],
        otherQueries: [],
      },
    ]);

    service.calculateFilterCount();

    expect(service.filteredCount()).toBe(1);
    expect(service.showSelectedFilters()).toBe(true);
  });

  it('should keep unset switch filters unfiltered', () => {
    service.setFilters([
      {
        label: 'Enabled',
        query: 'enabled',
        type: FilterType.Switch,
        value: undefined,
        options: [],
        otherQueries: [],
      },
    ]);

    service.calculateFilterCount();

    expect(service.filteredCount()).toBe(0);
    expect(service.showSelectedFilters()).toBe(false);
  });

  it('should set showSelectedFilters to false when filteredCount is zero', () => {
    vi.spyOn(service.showSelectedFilters, 'set');

    service.setFilters([]);
    service.calculateFilterCount();

    expect(service.filteredCount()).toBe(0);
    expect(service.showSelectedFilters.set).toHaveBeenCalledWith(false);
  });

  it('should build filters texts from filterResults', () => {
    const filters: FilterResult[] = [
      {
        query: 'filter1',
        value: [1],
        type: FilterType.Checkbox,
        options: [{ label: 'Submitted', value: 1 }],
        otherQueries: [],
      },
      {
        query: 'filter3',
        value: 1,
        type: FilterType.Radio,
        options: [{ label: 'Active', value: 1 }],
        otherQueries: [],
      },
    ];
    service.filterResults.set(filters);
    expect(service.buildFiltersText()).toEqual('Submitted - Active');
  });

  it('should include false switch filters in the selected-filter text', () => {
    service.setFilters([
      {
        label: 'Enabled',
        query: 'enabled',
        type: FilterType.Switch,
        value: false,
        options: undefined,
        otherQueries: [],
      },
    ]);

    expect(service.buildFiltersText()).toBe('Enabled');
  });

  it('should build filters texts from filterResults for currency', () => {
    const filters: FilterResult[] = [
      {
        query: 'filter1',
        type: FilterType.Currency,
        label: 'Amount',
        value: {
          currency: 'USD',
        },
        otherQueries: [],
      },
    ];
    service.filterResults.set(filters);
    expect(service.buildFiltersText()).toEqual('Amount - Currency: USD');
  });

  it('should build filters texts from filterResults for datepicker', () => {
    const filters: FilterResult[] = [
      {
        query: 'filter1',
        type: FilterType.DatePicker,
        label: 'Created At',
        value: ['2025-01-01T00:00:00', '2025-01-31T00:00:00'],
        otherQueries: [],
      },
    ];
    service.filterResults.set(filters);
    expect(service.buildFiltersText()).toEqual('Created At 01/01/2025 00:00 - 31/01/2025 00:00');
  });

  it('should build filter from queryParams', () => {
    const filterConfigs: FilterConfig[] = [
      {
        title: 'Filter 1',
        query: 'types',
        type: FilterType.Checkbox,
        options: [
          { label: 'Type 1', value: 1 },
          { label: 'Type 2', value: 2 },
        ],
        selectedOptions: undefined,
      },
      {
        title: 'Filter 2',
        query: 'status',
        type: FilterType.Checkbox,
        options: [
          { label: 'Status 1', value: 1 },
          { label: 'Status 2', value: 2 },
        ],
        selectedOptions: undefined,
      },
    ];
    service.buildFilterFromQueryParam(filterConfigs);
    expect(service.filterResults()).toEqual([
      {
        query: 'types',
        options: [
          { label: 'Type 1', value: 1 },
          { label: 'Type 2', value: 2 },
        ],
        value: [1, 2],
        type: 1,
        label: 'Filter 1',
        otherQueries: [],
      },
      {
        query: 'status',
        options: [
          { label: 'Status 1', value: 1 },
          { label: 'Status 2', value: 2 },
        ],
        value: [1],
        type: 1,
        label: 'Filter 2',
        otherQueries: [],
      },
    ]);
  });

  it('should build a false switch filter from a false query parameter', () => {
    activatedRouteSpy.snapshot.queryParams['enabled'] = 'false';
    const filterConfigs: FilterConfig[] = [
      {
        title: 'Enabled',
        query: 'enabled',
        type: FilterType.Switch,
        options: undefined,
        selectedOptions: undefined,
        switchConfig: { label: 'Enabled' },
      },
    ];

    service.buildFilterFromQueryParam(filterConfigs);

    expect(service.filterResults()[0].value).toBe(false);
  });

  it('should clean up value and convert string to number if so', () => {
    expect(service.cleanUpValues(['1', '2'], FilterType.Checkbox)).toEqual([1, 2]);
    expect(service.cleanUpValues([1, 2], FilterType.Checkbox)).toEqual([1, 2]);
    expect(service.cleanUpValues('test', FilterType.Select)).toEqual(['test']);
    expect(service.cleanUpValues(['test'], FilterType.Select)).toEqual(['test']);
  });

  it('should check hasQuery when there is result', () => {
    service.filterResults.set([
      {
        query: 'types',
        options: [
          { label: 'Type 1', value: 1 },
          { label: 'Type 2', value: 2 },
        ],
        value: [1, 2],
        type: 1,
        label: 'Filter 1',
        otherQueries: [],
      },
    ]);
    expect(service.hasQuery()).toBe(true);
  });

  it('should check hasQuery when there is pageNumber', () => {
    service.pageNumber = 2;
    expect(service.hasQuery()).toBe(true);
  });

  it('should check hasQuery when there is pageSize', () => {
    service.pageSize = 25;
    expect(service.hasQuery()).toBe(true);
  });

  it('should update the options of Currency filters', () => {
    const mockOptions: Option[] = [
      { value: 'USD', label: 'USD' },
      { value: 'EUR', label: 'Euro' },
    ];
    service.filterResults.set([
      {
        query: 'amountIn',
        value: ['USD'],
        type: FilterType.Currency,
        options: [],
        label: 'Amount In',
        otherQueries: [],
      },
    ]);
    service.setOptions('amountIn', mockOptions);
    expect(service.filterResults()[0].options).toEqual(mockOptions);
  });

  it('should update filter with currency when firstQuery matches key', () => {
    filterConfig.currencyConfig!.mode = 'default';
    key = 'first';
    data = ['GBP'];
    service.handleCurrencyFilter(filterConfig, filter, data, key);

    expect(filter.value).toEqual({ currency: 'GBP' });
  });

  it('should update filter with an array when mode is multiple and firstQuery matches key', () => {
    filterConfig.currencyConfig!.mode = 'multiple';

    key = 'first';
    data = ['GBP', 'USD'];

    service.handleCurrencyFilter(filterConfig, filter, data, key);

    expect(filter.value).toEqual({ currency: ['GBP', 'USD'] });
  });

  it('should update filter with minAmount when secondQuery matches key', () => {
    key = 'second';
    data = [100];

    service.handleCurrencyFilter(filterConfig, filter, data, key);

    expect(filter.value).toEqual({ minAmount: 100 });
  });

  it('should update filter with maxAmount when thirdQuery matches key', () => {
    key = 'third';
    data = [1000];

    service.handleCurrencyFilter(filterConfig, filter, data, key);

    expect(filter.value).toEqual({ maxAmount: 1000 });
  });

  it('should set page parameters to default when no query Parameters are provided', () => {
    const queryParams: Params = {};
    service.setPageParameters(queryParams);
    expect(service.pageSize).toEqual(DEFAULT_TABLE_CONFIG.pageSize);
    expect(service.pageNumber).toEqual(DEFAULT_TABLE_CONFIG.pageIndex);
  });

  it('should return the length of the currency array when item.value.currency is an array', () => {
    const item = { value: { currency: ['USD', 'EUR', 'GBP'] } } as FilterResult;
    expect(service.calculateCurrencyCount(item)).toBe(3);
  });

  it('should return 1 when item.value.currency is null', () => {
    const item = { value: { currency: 'GBP' } } as FilterResult;
    expect(service.calculateCurrencyCount(item)).toBe(1);
  });

  it('should return 1 when item.value.currency is an empty array', () => {
    const item = { value: { minAmount: 1000 } } as FilterResult;
    expect(service.calculateCurrencyCount(item)).toBe(1);
  });

  it('should initialize filter.value as an empty array if it is undefined or empty', () => {
    const filterConfig = { datepickerConfig: { firstQuery: 'startDate' } } as FilterConfig;
    const filter = {} as FilterResult;
    const data = new Date();
    const key = 'startDate';

    service.handleDatePickerFilter(filterConfig, filter, data, key);

    expect(filter.value).toEqual([data]);
  });

  it('should add data at the beginning if firstQuery matches key and filter.value has one item', () => {
    const filterConfig = { datepickerConfig: { firstQuery: 'startDate' } } as FilterConfig;
    const filter = { value: [new Date('2024-01-01')] } as FilterResult;
    const data = new Date('2024-02-01');
    const key = 'startDate';

    service.handleDatePickerFilter(filterConfig, filter, data, key);

    expect(filter.value).toEqual([data, new Date('2024-01-01')]);
  });

  it('should push data to filter.value if firstQuery matches key and filter.value has more than one item', () => {
    const filterConfig = { datepickerConfig: { firstQuery: 'startDate' } } as FilterConfig;
    const filter = { value: [new Date('2024-01-01'), new Date('2024-01-15')] } as FilterResult;
    const data = new Date('2024-02-01');
    const key = 'startDate';

    service.handleDatePickerFilter(filterConfig, filter, data, key);

    expect(filter.value).toEqual([new Date('2024-01-01'), new Date('2024-01-15')]);
  });

  it('should push data to filter.value if secondQuery matches key', () => {
    const filterConfig = { datepickerConfig: { secondQuery: 'endDate' } } as FilterConfig;
    const filter = { value: [new Date('2024-01-01')] } as FilterResult;
    const data = new Date('2024-03-01');
    const key = 'endDate';

    service.handleDatePickerFilter(filterConfig, filter, data, key);

    expect(filter.value).toEqual([new Date('2024-01-01'), data]);
  });

  it('should do nothing if neither firstQuery nor secondQuery match the key', () => {
    const filterConfig = {
      datepickerConfig: { firstQuery: 'startDate', secondQuery: 'endDate' },
    } as FilterConfig;
    const filter = { value: [new Date('2024-01-01')] } as FilterResult;
    const data = new Date('2024-03-01');
    const key = 'anotherDate';

    service.handleDatePickerFilter(filterConfig, filter, data, key);

    expect(filter.value).toEqual([new Date('2024-01-01')]);
  });

  it('should return full text with currency, min and max amounts', () => {
    const result: FilterResult = {
      label: 'Amount Filter',
      value: {
        currency: 'USD',
        minAmount: 100,
        maxAmount: 500,
      },
    } as any;

    const text = service.buildCurrencyText(result);

    expect(text).toBe(
      'Amount Filter - Currency: USD Amount Filter - Min Amount: 100 Amount Filter - max Amount: 500'
    );
  });

  it('should return text with only currency', () => {
    const result: FilterResult = {
      label: 'Currency Filter',
      value: {
        currency: 'EUR',
      },
    } as any;

    const text = service.buildCurrencyText(result);

    expect(text).toBe('Currency Filter - Currency: EUR');
  });

  it('should return text with only minAmount', () => {
    const result: FilterResult = {
      label: 'Min Filter',
      value: {
        minAmount: 200,
      },
    } as any;

    const text = service.buildCurrencyText(result);

    expect(text).toBe('Min Filter - Min Amount: 200');
  });

  it('should return text with only maxAmount', () => {
    const result: FilterResult = {
      label: 'Max Filter',
      value: {
        maxAmount: 300,
      },
    } as any;

    const text = service.buildCurrencyText(result);

    expect(text).toBe('Max Filter - max Amount: 300');
  });

  it('should return empty string if no value is provided', () => {
    const result: FilterResult = {
      label: 'Empty Filter',
      value: {},
    } as any;

    const text = service.buildCurrencyText(result);

    expect(text).toBe('');
  });

  it('should return empty string if value is undefined', () => {
    const result: FilterResult = {
      label: 'Undefined Value Filter',
      value: undefined as any,
    } as any;

    const text = service.buildCurrencyText(result);

    expect(text).toBe('');
  });

  it('should return [1] for Checkbox when value is "true"', () => {
    const result = service.cleanUpBooleanValue('true', FilterType.Checkbox);
    expect(result).toEqual([1]);
  });

  it('should return [2] for Checkbox when value is not "true"', () => {
    const result = service.cleanUpBooleanValue('false', FilterType.Checkbox);
    expect(result).toEqual([2]);
  });

  it('should return 1 for Radio when value is "true"', () => {
    const result = service.cleanUpBooleanValue('true', FilterType.Radio);
    expect(result).toBe(1);
  });

  it('should return 2 for Radio when value is not "true"', () => {
    const result = service.cleanUpBooleanValue('false', FilterType.Radio);
    expect(result).toBe(2);
  });

  it('should return undefined for other types', () => {
    const result = service.cleanUpBooleanValue('true', FilterType.DatePicker);
    expect(result).toBeUndefined();
  });

  it('should preserve false for switch query parameters', () => {
    expect(service.cleanUpBooleanValue('false', FilterType.Switch)).toBe(false);
  });

  it('should preserve true for switch query parameters', () => {
    expect(service.cleanUpBooleanValue('true', FilterType.Switch)).toBe(true);
  });
});
