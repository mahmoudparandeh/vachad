import {
  CandyDate,
  type CandyDateMode,
  type CandyDateType,
  type NzDateAdapter,
  type WeekDayIndex,
} from 'ng-zorro-antd/core/time';

// در نسخهٔ ۲۲٫۲٫۱ شبکه و ناوبری کتابخانه هنوز CandyDate را فراخوانی می‌کنند.
// این پل فقط عملیات تاریخ همان کلاس عمومی را به سازگارکننده می‌سپارد؛ قالب و تعامل کنترل متعلق به ان‌جی‌زورو است.
// برنامه یک تقویم سراسری دارد. پس از حذف CandyDate در ارتقای کتابخانه، این پل و آزمون سازگاری آن حذف شوند.
export function bridgeLegacyPicker(adapter: NzDateAdapter<Date, string>): void {
  const native = (value: CandyDateType): Date | null =>
    value instanceof CandyDate ? value.nativeDate : (value ?? null);
  const rank = (date: Date, grain: CandyDateMode): number => {
    const year = adapter.getYear(date),
      month = adapter.getMonth(date);
    switch (grain) {
      case 'decade':
        return Math.floor(year / 10);
      case 'year':
        return year;
      case 'quarter':
        return year * 4 + Math.floor(month / 3);
      case 'month':
        return year * 12 + month;
      case 'hour':
        return Math.floor(date.getTime() / 3600000);
      case 'minute':
        return Math.floor(date.getTime() / 60000);
      case 'second':
        return Math.floor(date.getTime() / 1000);
      default:
        return year * 10000 + month * 100 + adapter.getDate(date);
    }
  };
  Object.assign(CandyDate.prototype, {
    getYear(this: CandyDate) {
      return adapter.getYear(this.nativeDate);
    },
    getMonth(this: CandyDate) {
      return adapter.getMonth(this.nativeDate);
    },
    getDate(this: CandyDate) {
      return adapter.getDate(this.nativeDate);
    },
    getDay(this: CandyDate) {
      return adapter.getDayOfWeek(this.nativeDate);
    },
    getQuarter(this: CandyDate) {
      return adapter.getQuarter(this.nativeDate);
    },
    setYear(this: CandyDate, year: number) {
      return new CandyDate(adapter.setYear(this.nativeDate, year));
    },
    setMonth(this: CandyDate, month: number) {
      return new CandyDate(adapter.setMonth(this.nativeDate, month));
    },
    setDate(this: CandyDate, day: number) {
      return new CandyDate(adapter.setDate(this.nativeDate, day));
    },
    setQuarter(this: CandyDate, quarter: number) {
      return new CandyDate(adapter.setQuarter(this.nativeDate, quarter));
    },
    setHms(this: CandyDate, hour: number, minute: number, second: number) {
      return new CandyDate(adapter.setTime(this.nativeDate, hour, minute, second));
    },
    addYears(this: CandyDate, years: number) {
      return new CandyDate(adapter.addCalendarYears(this.nativeDate, years));
    },
    addMonths(this: CandyDate, months: number) {
      return new CandyDate(adapter.addCalendarMonths(this.nativeDate, months));
    },
    addDays(this: CandyDate, days: number) {
      return new CandyDate(adapter.addCalendarDays(this.nativeDate, days));
    },
    setDay(this: CandyDate, day: number, options?: { weekStartsOn: WeekDayIndex }) {
      const first = options?.weekStartsOn ?? adapter.getFirstDayOfWeek();
      const offset = (adapter.getDayOfWeek(this.nativeDate) - first + 7) % 7;
      return new CandyDate(
        adapter.addCalendarDays(this.nativeDate, -offset + ((day - first + 7) % 7)),
      );
    },
    calendarStart(this: CandyDate, options?: { weekStartsOn: WeekDayIndex | undefined }) {
      const start = adapter.calendarStartOfMonth(this.nativeDate);
      const first = options?.weekStartsOn ?? adapter.getFirstDayOfWeek();
      return new CandyDate(
        adapter.addCalendarDays(start, -(adapter.getDayOfWeek(start) - first + 7) % 7),
      );
    },
    isSame(this: CandyDate, value: CandyDateType, grain: CandyDateMode = 'day') {
      const date = native(value);
      return !!date && adapter.isValid(date) && rank(this.nativeDate, grain) === rank(date, grain);
    },
    isBefore(this: CandyDate, value: CandyDateType, grain: CandyDateMode = 'day') {
      const date = native(value);
      return !!date && adapter.isValid(date) && rank(this.nativeDate, grain) < rank(date, grain);
    },
    isFirstDayOfMonth(this: CandyDate) {
      return adapter.isFirstDayOfMonth(this.nativeDate);
    },
    isLastDayOfMonth(this: CandyDate) {
      return adapter.isLastDayOfMonth(this.nativeDate);
    },
  } satisfies Partial<CandyDate>);
}
