import { toLatinDigits } from './digits';

/**
 * Validates an Iranian national code (کد ملی) using the official checksum.
 *
 * Rules:
 *   - exactly 10 digits,
 *   - not a repeated single digit (0000000000, 1111111111, ...),
 *   - weighted sum modulo 11 must match the check digit.
 */
export function isValidIranianNationalCode(value: string): boolean {
  const code = toLatinDigits(value);
  if (code.length !== 10 || /^(\d)\1{9}$/.test(code)) {
    return false;
  }

  const checkDigit = Number(code[9]);
  let sum = 0;
  for (let index = 0; index < 9; index += 1) {
    sum += Number(code[index]) * (10 - index);
  }

  const remainder = sum % 11;
  const expected = remainder < 2 ? remainder : 11 - remainder;
  return expected === checkDigit;
}

/** Canonical storage format: the 10 ASCII digits. */
export function normalizeNationalCode(value: string): string {
  return toLatinDigits(value);
}
