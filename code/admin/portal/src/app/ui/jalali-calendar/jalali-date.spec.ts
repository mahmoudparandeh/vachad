import { describe, expect, it } from 'vitest';
import {
  gregorianFromJalali,
  jalaliFromGregorian,
  parseJalali,
  daysInJalaliMonth,
} from './jalali-date';

describe('Jalali dates', () => {
  it('converts Nowruz to a Gregorian date without a timezone shift', () => {
    expect(gregorianFromJalali(1403, 1, 1)).toBe('2024-03-20');
  });
  it('accepts Esfand 30 in a leap year', () => {
    expect(gregorianFromJalali(1399, 12, 30)).toBe('2021-03-20');
  });
  it('rejects Esfand 30 in a non-leap year', () => {
    expect(gregorianFromJalali(1400, 12, 30)).toBeNull();
  });
  it('rejects invalid calendar days', () => {
    expect(gregorianFromJalali(1403, 7, 31)).toBeNull();
  });
  it('parses Persian digits', () => {
    expect(parseJalali('۱۴۰۳/۰۱/۰۱')).toBe('2024-03-20');
  });
  it('parses Arabic digits', () => {
    expect(parseJalali('١٤٠٣/٠١/٠١')).toBe('2024-03-20');
  });
  it('round-trips a date-only API value', () => {
    expect(jalaliFromGregorian('2024-03-20')).toEqual({ year: 1403, month: 1, day: 1 });
  });
  it('uses a 29-day final month in a non-leap year', () => {
    expect(daysInJalaliMonth(1400, 12)).toBe(29);
  });
});
