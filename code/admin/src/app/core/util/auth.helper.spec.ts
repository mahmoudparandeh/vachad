import { describe, expect, it } from 'vitest';
import { isValidNationalId, toEnglishDigits } from './auth.helper';

describe('identity input normalization', () => {
  it('normalizes Persian and Arabic digits without losing a leading zero', () => {
    expect(toEnglishDigits('۰۰۱۲٣٤٥٦٧٩')).toBe('0012345679');
  });

  it('validates the national code checksum after normalization', () => {
    expect(isValidNationalId('۰۰۱۲۳۴۵۶۷۹')).toBe(true);
    expect(isValidNationalId('0000000000')).toBe(false);
    expect(isValidNationalId('0012345678')).toBe(false);
  });
});
