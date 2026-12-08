import { inject, Injectable, Injector, Provider } from '@angular/core';
import { faIR } from 'date-fns/locale/fa-IR';
import moment from 'jalali-moment';
import { CANDY_DATE_FACTORY, CandyDate, DateFnsDateAdapter, DateMode, NzDateAdapter } from 'ngx-antd-jalali/core';
import { DATE_HELPER_SERVICE_FACTORY, DateHelperService, fa_IR, mergeDateConfig, NZ_DATE_CONFIG, NZ_DATE_FORMATS, NZ_DATE_LOCALE, NZ_I18N, NzI18nService } from 'ngx-antd-jalali/i18n';
import { toEnglishDigits } from './auth.helper';

/** Keep native local dates at the picker boundary; only calendar operations are Jalali. */
@Injectable()
class PersianDateAdapter extends DateFnsDateAdapter {
  override calendarStartOfMonth(date: Date): Date {
    return moment(date).locale('fa').startOf('month').toDate();
  }

  override getYear(date: Date): number {
    return moment(date).locale('fa').year();
  }

  override getMonth(date: Date): number {
    return moment(date).locale('fa').month();
  }

  override getDate(date: Date): number {
    return moment(date).locale('fa').date();
  }

  override setYear(date: Date, year: number): Date {
    return moment(date).locale('fa').year(year).toDate();
  }

  override addYears(date: Date, amount: number): Date {
    return moment(date).locale('fa').add(amount, 'year').toDate();
  }

  override setMonth(date: Date, month: number): Date {
    return moment(date).locale('fa').month(month).toDate();
  }

  override addMonths(date: Date, amount: number): Date {
    return moment(date).locale('fa').add(amount, 'month').toDate();
  }

  override setDate(date: Date, day: number): Date {
    return moment(date).locale('fa').date(day).toDate();
  }

  override isSame(first: Date, second: Date, mode: DateMode): boolean {
    if (mode === 'decade') return Math.floor(this.getYear(first) / 10) === Math.floor(this.getYear(second) / 10);
    return moment(first).locale('fa').isSame(moment(second).locale('fa'), mode === 'day' ? 'day' : mode);
  }

  override isBefore(first: Date, second: Date, mode: DateMode): boolean {
    if (mode === 'decade') return Math.floor(this.getYear(first) / 10) < Math.floor(this.getYear(second) / 10);
    return moment(first).locale('fa').isBefore(moment(second).locale('fa'), mode === 'day' ? 'day' : mode);
  }

  override isFirstDayOfMonth(date: Date): boolean {
    return this.getDate(date) === 1;
  }

  override isLastDayOfMonth(date: Date): boolean {
    return this.getDate(date) === moment(date).locale('fa').endOf('month').date();
  }

  override format(date: Date, displayFormat: string): string {
    return moment(date).locale('fa').format(displayFormat).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  }

  override parse(text: string, _format: string): Date {
    return parsePersianDate(text) ?? new Date(NaN);
  }
}

/** Strict round-trip checking prevents Moment from rolling invalid month/day values forward. */
export function parsePersianDate(text: string): Date | null {
  const normalized = toEnglishDigits(text).trim();
  if (!/^\d{4}\/\d{2}\/\d{2}$/.test(normalized)) return null;
  const year = Number(normalized.slice(0, 4));
  if (year < 1 || year > 3177) return null;
  const date = moment(normalized, 'jYYYY/jMM/jDD', 'en', true);
  return date.isValid() && date.format('jYYYY/jMM/jDD') === normalized ? date.toDate() : null;
}

/** Date-only API values must not be parsed as UTC or serialized with toISOString(). */
export function dateFromApi(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export function dateToApi(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Root configuration for the installed Jalali nz-date-picker entry point. */
export const PERSIAN_DATE_PROVIDERS: Provider[] = [
  // These dependencies are root-provided by the installed picker. Rebind them at
  // the lazy feature boundary so they resolve this feature's calendar and formats.
  NzI18nService,
  { provide: CandyDate, useFactory: CANDY_DATE_FACTORY, deps: [NzDateAdapter] },
  { provide: DateHelperService, useFactory: DATE_HELPER_SERVICE_FACTORY, deps: [Injector, NZ_DATE_CONFIG] },
  { provide: NZ_DATE_FORMATS, useFactory: () => mergeDateConfig(inject(NZ_DATE_CONFIG)).displayFormats },
  { provide: NzDateAdapter, useClass: PersianDateAdapter },
  { provide: NZ_I18N, useValue: fa_IR },
  { provide: NZ_DATE_LOCALE, useValue: faIR },
  { provide: NZ_DATE_CONFIG, useValue: {
    firstDayOfWeek: 6,
    displayFormats: {
      dateInput: 'YYYY/MM/DD', dateTimeInput: 'YYYY/MM/DD HH:mm:ss',
      dayLabel: 'D', weekLabel: 'ddd', monthLabel: 'MMM', yearLabel: 'YYYY',
      weekYearLabel: 'YYYY-ww', monthYearLabel: 'YYYY-MM',
      shortWeekLabel: 'ddd', veryShortWeekLabel: 'dd',
    },
  } },
];
