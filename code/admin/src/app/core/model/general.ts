export interface LocalizedName {
  fa: string;
  de: string;
  en: string;
}

export interface DateParts {
  /** ISO-style date string, e.g. "2026-12-02" */
  date: string;
  year: number;
  month: number;
  day: number;
  monthName: LocalizedName;
}

export interface JalaliDate extends DateParts {
  isLeapYear: boolean;
}

export type GregorianDate = DateParts;

export interface Weekday extends LocalizedName {
  /** 0 = Saturday ... 6 = Friday in the Jalali week (see note below) */
  index: number;
}

export interface DateInfo {
  timeZone: string;
  jalali: JalaliDate;
  gregorian: GregorianDate;
  weekday: Weekday;
}
