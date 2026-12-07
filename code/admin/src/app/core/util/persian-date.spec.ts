import { describe, expect, it } from 'vitest';
import { dateFromApi, dateToApi, parsePersianDate } from './persian-date';

describe('Persian date API boundary', () => {
  it.each(['1370/04/16', '۱۳۷۰/۰۴/۱۶', '١٣٧٠/٠٤/١٦'])(
    'converts %s to a date-only Gregorian API value without UTC serialization', (value) => {
      const date = parsePersianDate(value)!;

      expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([1991, 6, 7]);
      expect(dateToApi(date)).toBe('1991-07-07');
      expect(dateToApi(dateFromApi(dateToApi(date)))).toBe('1991-07-07');
    },
  );

  it.each(['1404/12/30', '1402/07/31', '1402/13/01', '1402/01/00', '1370/04/', '1370/4/16', '0000/01/01', '9999/01/01'])(
    'rejects invalid or incomplete Jalali date %s', (value) => {
      expect(parsePersianDate(value)).toBeNull();
    },
  );

  it.each(['2026-02-30', '2026-13-01', '1991-07-07T00:00:00Z', '', null])(
    'rejects invalid/non-date-only API value %s', (value) => {
      expect(dateFromApi(value)).toBeNull();
    },
  );
});
