import type { FieldTree } from '@angular/forms/signals';

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Converts Persian/Arabic-Indic digits to ASCII so users can type in either. */
export function toEnglishDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

/** Iranian national ID (کد ملی) checksum validation. */
export function isValidNationalId(raw: string): boolean {
  const v = toEnglishDigits(raw).trim();
  if (!/^\d{10}$/.test(v) || /^(\d)\1{9}$/.test(v)) return false;
  const sum = v
    .slice(0, 9)
    .split('')
    .reduce((acc, d, i) => acc + Number(d) * (10 - i), 0);
  const r = sum % 11;
  const check = Number(v[9]);
  return r < 2 ? check === r : check === 11 - r;
}

export function isValidMobile(raw: string): boolean {
  return /^09\d{9}$/.test(toEnglishDigits(raw).trim());
}

/** Template helpers for ng-zorro's nz-form-control. */
export function fieldStatus(field: FieldTree<string>): 'error' | '' {
  const s = field();
  return s.touched() && s.invalid() ? 'error' : '';
}

export function fieldError(field: FieldTree<string>): string {
  const s = field();
  const first = s.errors()[0];
  return s.touched() && first ? (first.message ?? '') : '';
}
