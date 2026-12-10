import { asciiDigits } from '../jalali-calendar/jalali-date';
export function validNationalCode(value: string): boolean {
  const digits = asciiDigits(value.trim());
  if (!/^\d{10}$/.test(digits) || /^(\d)\1{9}$/.test(digits)) return false;
  const sum = Array.from(digits.slice(0, 9), (digit, index) => Number(digit) * (10 - index)).reduce(
    (a, b) => a + b,
    0,
  );
  const remainder = sum % 11;
  return Number(digits[9]) === (remainder < 2 ? remainder : 11 - remainder);
}
