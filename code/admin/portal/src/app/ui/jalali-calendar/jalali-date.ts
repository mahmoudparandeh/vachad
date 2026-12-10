const DAY_MS = 86_400_000;
export const MIN_JALALI_YEAR = 1200;
export const MAX_JALALI_YEAR = 1600;
export const jalaliMonths = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];
const partsFormatter = new Intl.DateTimeFormat('en-US-u-ca-persian', {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  timeZone: 'UTC',
});

export function asciiDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) =>
    String(digit.charCodeAt(0) - (digit <= '۹' && digit >= '۰' ? 1776 : 1632)),
  );
}

export function jalaliFromGregorian(value: string | Date) {
  const date =
    value instanceof Date ? value : new Date(value.length === 10 ? value + 'T12:00:00Z' : value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = partsFormatter.formatToParts(date);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: get('year'), month: get('month'), day: get('day') };
}

export function gregorianFromJalali(year: number, month: number, day: number): string | null {
  if (
    !Number.isInteger(year) ||
    year < MIN_JALALI_YEAR ||
    year > MAX_JALALI_YEAR ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12 ||
    !Number.isInteger(day) ||
    day < 1 ||
    day > 31
  )
    return null;
  const target = year * 10000 + month * 100 + day;
  let low = Math.floor(Date.UTC(year + 621, 0, 1) / DAY_MS);
  let high = Math.floor(Date.UTC(year + 622, 11, 31) / DAY_MS);
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const date = new Date(middle * DAY_MS + DAY_MS / 2);
    const parts = jalaliFromGregorian(date);
    if (!parts) return null;
    const current = parts.year * 10000 + parts.month * 100 + parts.day;
    if (current === target) return date.toISOString().slice(0, 10);
    if (current < target) low = middle + 1;
    else high = middle - 1;
  }
  return null;
}

export function jalaliText(value: string | null | undefined): string {
  if (!value) return '';
  const parts = jalaliFromGregorian(value);
  return parts
    ? `${parts.year}/${String(parts.month).padStart(2, '0')}/${String(parts.day).padStart(2, '0')}`
    : '';
}

export function parseJalali(value: string): string | null {
  const match = asciiDigits(value.trim()).match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  return match ? gregorianFromJalali(Number(match[1]), Number(match[2]), Number(match[3])) : null;
}

export function daysInJalaliMonth(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return gregorianFromJalali(year, month, 30) ? 30 : 29;
}
