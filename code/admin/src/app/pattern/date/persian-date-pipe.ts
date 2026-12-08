import { Pipe, PipeTransform } from '@angular/core';

export type PersianDateFormat = 'date' | 'datetime' | 'time' | 'long';

const OPTIONS: Record<PersianDateFormat, Intl.DateTimeFormatOptions> = {
  date: { year: 'numeric', month: '2-digit', day: '2-digit' },
  time: { hour: '2-digit', minute: '2-digit', hour12: false },
  datetime: {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  },
  long: { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' },
};

// Has an explicit zone: "Z" or "+03:30" / "-0500" at the end
const HAS_TZ = /(Z|[+-]\d{2}:?\d{2})$/i;

/**
 * Usage:
 *   {{ item.createdAt | persianDate }}                    -> ۱۴۰۵/۰۹/۰۳
 *   {{ item.createdAt | persianDate: 'datetime' }}        -> ۱۴۰۵/۰۹/۰۳، ۱۳:۵۰
 *   {{ item.createdAt | persianDate: 'long' }}            -> سه‌شنبه ۳ آذر ۱۴۰۵
 *   {{ item.createdAt | persianDate: 'date' : false }}    -> 1405/09/03 (latin digits)
 */
@Pipe({ name: 'persianDate' })
export class PersianDatePipe implements PipeTransform {
  transform(
    value: string | Date | null | undefined,
    format: PersianDateFormat = 'date',
    persianDigits = true,
  ): string {
    if (!value) return '';

    const date = this.toDate(value);
    if (isNaN(date.getTime())) return '';

    const locale = persianDigits ? 'fa-IR-u-ca-persian' : 'fa-IR-u-ca-persian-nu-latn';

    return new Intl.DateTimeFormat(locale, {
      ...OPTIONS[format],
      timeZone: 'Asia/Tehran',
    }).format(date);
  }

  private toDate(value: string | Date): Date {
    if (value instanceof Date) return value;

    // Backend UTC strings often come without "Z" (e.g. "2026-11-24T10:00:00").
    // Without it, JS parses them as local time and the result shifts. Force UTC.
    const isoLike = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value);
    const normalized = isoLike && !HAS_TZ.test(value) ? value.replace(' ', 'T') + 'Z' : value;

    return new Date(normalized);
  }
}
