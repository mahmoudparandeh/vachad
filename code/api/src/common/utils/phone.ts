import { toLatinDigits } from './digits';

/**
 * Normalises an Iranian mobile number to the canonical `09xxxxxxxxx` form.
 *
 * Accepted inputs: `09121234567`, `9121234567`, `+989121234567`,
 * `00989121234567`, with Persian/Arabic digits or separators.
 * Anything else is returned as plain digits so callers can reject it.
 */
export function normalizeIranianPhone(value: string): string {
  let digits = toLatinDigits(value);

  if (digits.startsWith('0098')) {
    digits = `0${digits.slice(4)}`;
  } else if (digits.startsWith('98') && digits.length === 12) {
    digits = `0${digits.slice(2)}`;
  } else if (digits.length === 10 && digits.startsWith('9')) {
    digits = `0${digits}`;
  }

  return digits;
}

/** `09` followed by exactly nine digits. */
export function isValidIranianPhone(value: string): boolean {
  return /^09\d{9}$/.test(normalizeIranianPhone(value));
}
