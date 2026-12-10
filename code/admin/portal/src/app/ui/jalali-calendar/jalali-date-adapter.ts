import { Injectable } from '@angular/core';
import { NzDateAdapter } from 'ng-zorro-antd/core/time';
import { bridgeLegacyPicker } from './jalali-candy-date';
import {
  asciiDigits,
  daysInJalaliMonth,
  gregorianFromJalali,
  jalaliFromGregorian,
  jalaliMonths,
  MAX_JALALI_YEAR,
  MIN_JALALI_YEAR,
  parseJalali,
} from './jalali-date';

const weekdays = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
const pad = (value: number) => String(value).padStart(2, '0');

// تاریخ Date در کنترل به وقت محلی است؛ مرز API همیشه تاریخ میلادی بدون ساعت می‌ماند.
export function localDateOnly(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export function fromDateOnly(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year!, month! - 1, day!);
  return localDateOnly(date) === value ? date : null;
}

@Injectable()
export class JalaliDateAdapter extends NzDateAdapter<Date, string> {
  constructor() {
    super();
    this.setLocale('fa-IR');
    bridgeLegacyPicker(this);
  }
  today(): Date {
    return new Date();
  }
  createDate(year: number, month: number, day: number): Date {
    const iso = gregorianFromJalali(year, month + 1, day);
    return iso ? fromDateOnly(iso)! : this.invalid();
  }
  clone(date: Date): Date {
    return new Date(date.getTime());
  }
  private parts(date: Date) {
    return jalaliFromGregorian(localDateOnly(date));
  }
  getYear(date: Date): number {
    return this.parts(date)?.year ?? NaN;
  }
  getMonth(date: Date): number {
    return (this.parts(date)?.month ?? NaN) - 1;
  }
  getDate(date: Date): number {
    return this.parts(date)?.day ?? NaN;
  }
  getDayOfWeek(date: Date): number {
    return date.getDay();
  }
  getNumDaysInMonth(date: Date): number {
    return daysInJalaliMonth(this.getYear(date), this.getMonth(date) + 1);
  }
  getYearName(date: Date): string {
    return String(this.getYear(date));
  }
  getMonthNames(_style: 'long' | 'short' | 'narrow'): string[] {
    return [...jalaliMonths];
  }
  getDateNames(): string[] {
    return Array.from({ length: 31 }, (_, index) => (index + 1).toLocaleString('fa-IR'));
  }
  getDayOfWeekNames(style: 'long' | 'short' | 'narrow'): string[] {
    return style === 'long' ? [...weekdays] : ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];
  }
  getFirstDayOfWeek(): number {
    return 6;
  }
  addCalendarYears(date: Date, years: number): Date {
    return this.setYear(date, this.getYear(date) + years);
  }
  addCalendarMonths(date: Date, months: number): Date {
    return this.setMonth(date, this.getMonth(date) + months);
  }
  addCalendarDays(date: Date, days: number): Date {
    const result = this.clone(date);
    result.setDate(result.getDate() + days);
    return result;
  }
  private clamped(date: Date, year: number, month: number): Date {
    const result = this.createDate(
      year,
      month,
      Math.min(this.getDate(date), daysInJalaliMonth(year, month + 1)),
    );
    return this.setTime(result, date.getHours(), date.getMinutes(), date.getSeconds());
  }
  setYear(date: Date, year: number): Date {
    return this.clamped(date, year, this.getMonth(date));
  }
  setMonth(date: Date, month: number): Date {
    const year = this.getYear(date) + Math.floor(month / 12);
    return this.clamped(date, year, ((month % 12) + 12) % 12);
  }
  setDate(date: Date, day: number): Date {
    return this.addCalendarDays(
      this.createDate(this.getYear(date), this.getMonth(date), 1),
      day - 1,
    );
  }
  format(date: Date, displayFormat: unknown): string {
    if (!this.isValid(date)) return '';
    const year = this.getYear(date),
      month = this.getMonth(date),
      day = this.getDate(date);
    const tokens: Record<string, string> = {
      yyyy: String(year),
      YYYY: String(year),
      yy: String(year).slice(-2),
      MMMM: jalaliMonths[month]!,
      MMM: jalaliMonths[month]!,
      MM: pad(month + 1),
      M: String(month + 1),
      dd: pad(day),
      DD: pad(day),
      d: String(day),
      D: String(day),
      EEEE: weekdays[date.getDay()]!,
      EEE: weekdays[date.getDay()]!,
      E: weekdays[date.getDay()]!,
      EEEEEE: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'][date.getDay()]!,
      EEEEE: ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'][date.getDay()]!,
      HH: pad(date.getHours()),
      H: String(date.getHours()),
      mm: pad(date.getMinutes()),
      m: String(date.getMinutes()),
      ss: pad(date.getSeconds()),
      s: String(date.getSeconds()),
      Q: String(this.getQuarter(date)),
      ww: pad(this.getISOWeek(date)),
      w: String(this.getISOWeek(date)),
    };
    return String(displayFormat ?? 'yyyy/MM/dd').replace(
      /'[^']*'|yyyy|YYYY|MMMM|MMM|MM|M|yy|dd|DD|d|D|EEEEEE|EEEEE|EEEE|EEE|E|HH|H|mm|m|ss|s|Q|ww|w/g,
      (token) => (token.startsWith("'") ? token.slice(1, -1) : (tokens[token] ?? token)),
    );
  }
  parse(value: unknown, _parseFormat: unknown): Date | null {
    if (value == null || value === '') return null;
    if (value instanceof Date) return this.clone(value);
    if (typeof value !== 'string') return this.invalid();
    const iso = parseJalali(value);
    return iso ? fromDateOnly(iso) : this.invalid();
  }
  override deserialize(value: unknown): Date | null {
    if (value == null || value === '') return null;
    if (value instanceof Date) return this.clone(value);
    return typeof value === 'string' ? (fromDateOnly(value) ?? this.invalid()) : this.invalid();
  }
  isDateInstance(value: unknown): boolean {
    return value instanceof Date;
  }
  isValid(date: Date): boolean {
    return date instanceof Date && !Number.isNaN(date.getTime());
  }
  invalid(): Date {
    return new Date(NaN);
  }
  getQuarter(date: Date): number {
    return Math.floor(this.getMonth(date) / 3) + 1;
  }
  setQuarter(date: Date, quarter: number): Date {
    return this.setMonth(date, (quarter - 1) * 3 + (this.getMonth(date) % 3));
  }
  startOfQuarter(date: Date): Date {
    return this.createDate(this.getYear(date), (this.getQuarter(date) - 1) * 3, 1);
  }
  getISOWeek(date: Date): number {
    const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    utc.setUTCDate(utc.getUTCDate() + 4 - (utc.getUTCDay() || 7));
    return Math.ceil(((utc.getTime() - Date.UTC(utc.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
  }
  override setTime(date: Date, hours: number, minutes: number, seconds: number): Date {
    const result = this.clone(date);
    result.setHours(hours, minutes, seconds, 0);
    return result;
  }
  override getHours(date: Date): number {
    return date.getHours();
  }
  override getMinutes(date: Date): number {
    return date.getMinutes();
  }
  override getSeconds(date: Date): number {
    return date.getSeconds();
  }
  override getMilliseconds(date: Date): number {
    return date.getMilliseconds();
  }
  override getTime(date: Date): number {
    return date.getTime();
  }
  override getCalendarId(_date: Date): string {
    return 'persian';
  }
  override getTimezoneOffset(date: Date): number {
    return date.getTimezoneOffset();
  }
  override addSeconds(date: Date, amount: number): Date {
    return new Date(date.getTime() + amount * 1000);
  }
  override parseTime(value: unknown, _format?: unknown): Date | null {
    if (value == null || value === '') return null;
    const match =
      typeof value === 'string'
        ? asciiDigits(value).match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
        : null;
    if (!match || Number(match[1]) > 23 || Number(match[2]) > 59 || Number(match[3] ?? 0) > 59)
      return this.invalid();
    return this.setTime(this.today(), Number(match[1]), Number(match[2]), Number(match[3] ?? 0));
  }
  readonly outsideRange = (date: Date): boolean => {
    const year = this.getYear(date);
    return year < MIN_JALALI_YEAR || year > MAX_JALALI_YEAR;
  };
}
