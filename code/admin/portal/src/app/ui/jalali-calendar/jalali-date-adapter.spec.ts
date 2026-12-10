import { JalaliDateAdapter, fromDateOnly, localDateOnly } from './jalali-date-adapter';
import { CandyDate } from 'ng-zorro-antd/core/time';

describe('Jalali date adapter', () => {
  const adapter = new JalaliDateAdapter();
  it('keeps the legacy NG-ZORRO picker grid and month navigation on the same Jalali adapter', () => {
    const value = new CandyDate(adapter.createDate(1403, 0, 1));
    expect(value.getYear()).toBe(1403);
    expect(localDateOnly(value.addMonths(1).nativeDate)).toBe('2024-04-20');
    expect(value.calendarStart({ weekStartsOn: 6 }).getDay()).toBe(6);
  });
  it('creates Nowruz using Persian year and month indices', () => {
    expect(localDateOnly(adapter.createDate(1403, 0, 1))).toBe('2024-03-20');
  });
  it('clamps a 31-day month when navigating to a 30-day month', () => {
    expect(
      adapter.format(adapter.addCalendarMonths(adapter.createDate(1403, 5, 31), 1), 'yyyy/MM/dd'),
    ).toBe('1403/07/30');
  });
  it('clamps leap Esfand when navigating to a non-leap year', () => {
    expect(
      adapter.format(adapter.addCalendarYears(adapter.createDate(1399, 11, 30), 1), 'yyyy/MM/dd'),
    ).toBe('1400/12/29');
  });
  it('crosses Nowruz in both directions without using Gregorian month arithmetic', () => {
    expect(
      adapter.format(adapter.addCalendarDays(adapter.createDate(1403, 0, 1), -1), 'yyyy/MM/dd'),
    ).toBe('1402/12/29');
    expect(
      adapter.format(adapter.addCalendarMonths(adapter.createDate(1403, 0, 1), -1), 'yyyy/MM/dd'),
    ).toBe('1402/12/01');
  });
  it('aligns the picker grid to Saturday', () => {
    const start = adapter.calendarStartOfWeek(adapter.createDate(1403, 0, 1));
    expect(start.getDay()).toBe(6);
    expect(localDateOnly(start)).toBe('2024-03-16');
  });
  it('rejects absent dates and accepts Persian and Arabic input digits', () => {
    expect(adapter.isValid(adapter.parse('۱۴۰۰/۱۲/۳۰', 'yyyy/MM/dd')!)).toBe(false);
    expect(localDateOnly(adapter.parse('١٤٠٣/٠١/٠١', 'yyyy/MM/dd')!)).toBe('2024-03-20');
  });
  it('round-trips API date-only values using local calendar fields', () => {
    expect(localDateOnly(fromDateOnly('1990-03-21')!)).toBe('1990-03-21');
    expect(fromDateOnly('2024-02-31')).toBeNull();
  });
});
