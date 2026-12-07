import { HttpParams } from '@angular/common/http';
import { add, format, parseISO, set, sub } from 'date-fns';
import { NzSafeAny } from 'ng-zorro-antd/core/types';
import { DisabledTimeConfig } from 'ng-zorro-antd/date-picker';
import { NzTableComponent } from 'ng-zorro-antd/table';
import { FilterConfig } from '../../pattern/filter/models/filter-config.interface';
import { FilterResult } from '../../pattern/filter/models/filter-result.interface';
import { FilterType } from '../../pattern/filter/models/filter-type.enum';
import { Option } from '../../pattern/filter/models/filter.interface';
import { DEFAULT_TABLE_CONFIG } from '../model/deafult-values';

export const mapEnumToSelectOptions = <
  T extends Record<string, string | number>,
  K extends T[keyof T] = T[keyof T],
>(
  enumType: T,
  excludedValues?: K[],
) => {
  return Object.keys(enumType)
    .filter((key) => isNaN(Number(key)))
    .filter((key) =>
      excludedValues?.length ? !excludedValues.includes(enumType[key as keyof T] as K) : true,
    )
    .map((key) => ({
      label: key.replace(/([a-z])([A-Z])/g, '$1 $2').trim(),
      value: enumType[key as keyof T],
    }));
};

export const getEnumKeyByValue = <T extends Record<string, string | number>>(
  enumType: T,
  value: T[keyof T],
) => {
  return Object.keys(enumType).find((key) => enumType[key as keyof T] === value);
};

export const getKeyByValue = (options: Option[], value: any) => {
  const found = options.find((option) => option.value === value);
  return found ? found.label : 'N/A';
};

export const generateDateTextFilter = (filter?: FilterResult): string => {
  return filter?.value?.length
    ? filter.label +
        ' ' +
        format(filter.value?.[0], 'dd/MM/yyyy HH:mm') +
        ' - ' +
        format(filter.value?.[1], 'dd/MM/yyyy HH:mm')
    : '';
};

export const clearFilterItems = (filters: FilterResult[], index: number, value: any) => {
  if (filters[index].type === FilterType.DatePicker) {
    return undefined;
  } else {
    return Array.isArray(filters[index].value)
      ? filters[index].value.filter((f: any) => f !== value)
      : undefined;
  }
};

export const clearFilterCurrencyItems = (
  filters: FilterResult[],
  index: number,
  value: any,
  type?: string,
) => {
  switch (type) {
    case 'currency': {
      if (Array.isArray(filters[index].value?.currency)) {
        filters[index].value.currency = filters[index].value.currency.filter(
          (f: any) => f !== value,
        );
      } else {
        filters[index].value.currency = undefined;
      }
      break;
    }
    case 'minAmount': {
      filters[index].value.minAmount = undefined;
      break;
    }
    case 'maxAmount': {
      filters[index].value.maxAmount = undefined;
      break;
    }
  }
  if (
    filters[index].value.currency === undefined &&
    filters[index].value.minAmount === undefined &&
    filters[index].value.maxAmount === undefined
  ) {
    return undefined;
  }
  return filters[index].value;
};

export const convertToUTC = (date: Date) => {
  const localDateWithZeroTime = set(date, { hours: 0, minutes: 0, seconds: 0, milliseconds: 0 });

  return new Date(
    Date.UTC(
      localDateWithZeroTime.getFullYear(),
      localDateWithZeroTime.getMonth(),
      localDateWithZeroTime.getDate(),
      0,
      0,
      0,
    ),
  );
};

export const convertToUTCEndTime = (date: Date) => {
  const localDateWithZeroTime = set(date, { hours: 0, minutes: 0, seconds: 0, milliseconds: 0 });

  return new Date(
    Date.UTC(
      localDateWithZeroTime.getFullYear(),
      localDateWithZeroTime.getMonth(),
      localDateWithZeroTime.getDate(),
      23,
      59,
      59,
    ),
  );
};

export const convertToUTCFromDateString = (date: string) => {
  return convertToUTC(parseISO(date));
};

export function parseUtcDateOnlyToLocal(iso: string): Date {
  const utc = new Date(iso);
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate());
}

export const addOrSubDays = (date: Date, days: number, type: 'sub' | 'add') => {
  if (type === 'add') {
    return add(date, { days });
  } else {
    return sub(date, { days });
  }
};

export const removeSpecialCharactersFromForm = (rawData: any): any => {
  const cleanedData: any = {};
  Object.keys(rawData).forEach((key) => {
    let value = rawData[key];
    if (typeof value === 'string') {
      value = removeSpecialCharacters(value);
    }
    cleanedData[key] = value;
  });
  return cleanedData;
};

export const removeSpecialCharacters = (data: string): string => {
  return data.replace(/[\t\r]/g, '').trim();
};

export const httpParamsToQueryParams = (params: HttpParams): Record<string, any> => {
  const queryParams: Record<string, any> = {};
  params.keys().forEach((key) => {
    const values = params.getAll(key);
    queryParams[key] = values!.length > 1 ? values : values![0]; // Use an array if multiple values exist
  });
  if (
    Object.keys(queryParams).length === 2 &&
    queryParams['pageNumber'] === DEFAULT_TABLE_CONFIG.pageIndex?.toString() &&
    queryParams['pageSize'] === DEFAULT_TABLE_CONFIG.pageSize?.toString()
  ) {
    return {};
  }
  return queryParams;
};

export const setTableConfig = (
  basicTable: NzTableComponent<any>,
  pageNumber: number,
  pageSize: number,
): void => {
  basicTable.nzPageIndex = pageNumber;
  basicTable.nzPageSize = pageSize;
  basicTable.nzPageSizeOptions = DEFAULT_TABLE_CONFIG.pageSizeOptions!;
  basicTable.onPageIndexChange(pageNumber);
  basicTable.onPageSizeChange(pageSize);
};

export const buildOtherQueries = (config: FilterConfig): string[] => {
  let otherQueries: string[] = [];
  if (config.type === FilterType.Currency) {
    otherQueries = buildCurrencyQueries(config);
  } else if (config.type === FilterType.DatePicker) {
    otherQueries = buildDatePickerQueries(config);
  }
  return otherQueries;
};

const buildCurrencyQueries = (config: FilterConfig): string[] => {
  const otherQueries: string[] = [];
  if (config.currencyConfig?.firstQuery) {
    otherQueries.push(config.currencyConfig.firstQuery);
  }
  if (config.currencyConfig?.secondQuery) {
    otherQueries.push(config.currencyConfig.secondQuery);
  }
  if (config.currencyConfig?.thirdQuery) {
    otherQueries.push(config.currencyConfig.thirdQuery);
  }
  return otherQueries;
};
const buildDatePickerQueries = (config: FilterConfig): string[] => {
  const otherQueries: string[] = [];
  if (config.datepickerConfig?.firstQuery) {
    otherQueries.push(config.datepickerConfig.firstQuery);
  }
  if (config.datepickerConfig?.secondQuery) {
    otherQueries.push(config.datepickerConfig.secondQuery);
  }
  return otherQueries;
};

export const buildFilterJSON = (filters?: FilterResult[]): string => {
  return JSON.stringify(
    filters?.map((f: FilterResult) => {
      return {
        query: f.query,
        value: f.value,
      };
    }),
  );
};

export const roundToPrecision = (val: number, precision: number): number => {
  const factor = Math.pow(10, precision);
  return Math.round(val * factor) / factor;
};

export const compareWith = (o1: NzSafeAny, o2: NzSafeAny): boolean => {
  return o1 === o2 || (typeof o1 === 'object' && o1?.id && o1?.id === o2?.id);
};

export const isNilOrEmpty = (v: any) => v === null || v === undefined || v === '';

export const disableFutureDates = (current: Date): boolean => {
  const today = new Date();
  today.setHours(23, 59, 59, 999); // Normalize to start of today
  return current.getTime() > today.getTime(); // Disable future dates
};

export const disableFutureTimes = (current: Date | Date[]): DisabledTimeConfig => {
  if (!current) {
    return {
      nzDisabledHours: () => [],
      nzDisabledMinutes: () => [],
      nzDisabledSeconds: () => [],
    };
  }
  const now = new Date();
  current = (current as Date[])[0] ?? current;

  // Only disable time if the selected date is today
  if (current.toDateString() === now.toDateString()) {
    return {
      nzDisabledHours: () =>
        Array.from({ length: 24 }, (_, i) => i).filter((i) => i > now.getHours()),

      nzDisabledMinutes: (hour: number) =>
        hour === now.getHours()
          ? Array.from({ length: 60 }, (_, i) => i).filter((i) => i > now.getMinutes())
          : [],

      nzDisabledSeconds: (hour: number, minute: number) =>
        hour === now.getHours() && minute === now.getMinutes()
          ? Array.from({ length: 60 }, (_, i) => i).filter((i) => i > now.getSeconds())
          : [],
    };
  }

  // If selected date is not today, don't disable any time
  return {
    nzDisabledHours: () => [],
    nzDisabledMinutes: () => [],
    nzDisabledSeconds: () => [],
  };
};

export const disableOutsideRange = (fromDateTime: string | Date) => {
  const fromDate = new Date(fromDateTime);
  const fromMidnight = new Date(fromDate.setHours(0, 0, 0, 0));

  return (current: Date): boolean => {
    const today = new Date();
    const nowMidnight = new Date(today.setHours(23, 59, 59, 999));

    // Disable if before the fromDate or after today
    return current < fromMidnight || current > nowMidnight;
  };
};

export const disableOutsideTime = (startDateTime: string | Date) => {
  const start = new Date(startDateTime);

  return (current: Date | Date[]): DisabledTimeConfig => {
    if (!current) {
      return {
        nzDisabledHours: () => [],
        nzDisabledMinutes: () => [],
        nzDisabledSeconds: () => [],
      };
    }

    const now = new Date();
    const selected = (current as Date[])[0] ?? current;

    const isSameDayAsStart = selected.toDateString() === start.toDateString();
    const isToday = selected.toDateString() === now.toDateString();

    const disabledHours: number[] = [];
    const disabledMinutesMap = new Map<number, number[]>();
    const disabledSecondsMap = new Map<string, number[]>(); // key: `${hour}:${minute}`

    if (isSameDayAsStart) {
      for (let h = 0; h < start.getHours(); h++) disabledHours.push(h);

      const hour = start.getHours();
      const minute = start.getMinutes();
      const second = start.getSeconds();

      if (!disabledMinutesMap.has(hour)) disabledMinutesMap.set(hour, []);
      for (let m = 0; m < minute; m++) disabledMinutesMap.get(hour)!.push(m);

      const key = `${hour}:${minute}`;
      disabledSecondsMap.set(key, []);
      for (let s = 0; s < second; s++) disabledSecondsMap.get(key)!.push(s);
    }

    if (isToday) {
      for (let h = now.getHours() + 1; h < 24; h++) {
        if (!disabledHours.includes(h)) disabledHours.push(h);
      }

      const hour = now.getHours();
      const minute = now.getMinutes();
      const second = now.getSeconds();

      if (!disabledMinutesMap.has(hour)) disabledMinutesMap.set(hour, []);
      for (let m = minute + 1; m < 60; m++) disabledMinutesMap.get(hour)!.push(m);

      const key = `${hour}:${minute}`;
      if (!disabledSecondsMap.has(key)) disabledSecondsMap.set(key, []);
      for (let s = second + 1; s < 60; s++) disabledSecondsMap.get(key)!.push(s);
    }

    return {
      nzDisabledHours: () => disabledHours,
      nzDisabledMinutes: (h: number) => disabledMinutesMap.get(h) ?? [],
      nzDisabledSeconds: (h: number, m: number) => disabledSecondsMap.get(`${h}:${m}`) ?? [],
    };
  };
};

export const adjustSecondIfSameHourMinute = (date1: Date | string, date2: Date | string): Date => {
  const d1 = new Date(date1);
  const d2 = new Date(date2);

  const isSameDay =
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const isSameHourMinute = d1.getHours() === d2.getHours() && d1.getMinutes() === d2.getMinutes();

  if (isSameDay && isSameHourMinute) {
    d2.setSeconds(d1.getSeconds() + 1);
  }

  return d2;
};

export const formatterNumber = (value: number): string => {
  if (value == null) return ''; //includes undefined too (==)
  const [integer, decimal] = value.toString().split('.');
  const formattedInteger = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimal != null ? `${formattedInteger}.${decimal}` : formattedInteger;
};

export const parserNumber = (value: string): number =>
  parseFloat(value?.replace(/\$\s?|(,*)/g, ''));

export const getDynamicRegexForRequiredAmount = (decimalPrecision: number) => {
  if (decimalPrecision) {
    return new RegExp(
      `^(?:[1-9]\\d*(?:\\.\\d{1,${decimalPrecision}})?|0\\.\\d{1,${decimalPrecision}})$`,
    );
  } else {
    return /^[1-9]\d*$/;
  }
};

export const getDynamicRegexWithMinusForRequiredAmount = (decimalPrecision: number) => {
  if (decimalPrecision) {
    return new RegExp(
      `^-?(?:[1-9]\\d*(?:\\.\\d{1,${decimalPrecision}})?|0\\.\\d{1,${decimalPrecision}})$`,
    );
  } else {
    return /^-?[1-9]\d*$/;
  }
};

export const getDynamicRegexForOptionalAmount = (decimalPrecision: number) => {
  if (decimalPrecision) {
    return new RegExp(`^(0|[1-9]\\d*)(\\.\\d{1,${decimalPrecision}})?$`);
  } else {
    return /^(0|[1-9]\d*)$/;
  }
};

export const getDynamicRegexWithMinusForOptionalAmount = (decimalPrecision: number) => {
  if (decimalPrecision) {
    return new RegExp(`^-?(0|[1-9]\\d*)(\\.\\d{1,${decimalPrecision}})?$`);
  } else {
    return /^-?(0|[1-9]\d*)$/;
  }
};

export const capitalizeFirstWord = (str: string): string => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export const formatOxfordList = (items: string[]): string => {
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
};

export const persianDate = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
  .format(new Date())
  .replaceAll('/', '-');
