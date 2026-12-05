import { toLatinDigits } from './digits';
import { isValidIranianNationalCode, normalizeNationalCode } from './national-code';
import { isValidIranianPhone, normalizeIranianPhone } from './phone';

describe('toLatinDigits', () => {
  it('converts Persian digits to ASCII', () => {
    expect(toLatinDigits('۰۹۱۲۱۲۳۴۵۶۷')).toBe('09121234567');
  });

  it('converts Arabic-Indic digits to ASCII', () => {
    expect(toLatinDigits('٠٩١٢١٢٣٤٥٦٧')).toBe('09121234567');
  });

  it('drops every non-digit character', () => {
    expect(toLatinDigits('0912-123 4567')).toBe('09121234567');
  });
});

describe('national code', () => {
  it('accepts a code whose checksum is valid', () => {
    expect(isValidIranianNationalCode('0012345679')).toBe(true);
  });

  it('accepts Persian digits', () => {
    expect(isValidIranianNationalCode('۰۰۱۲۳۴۵۶۷۹')).toBe(true);
  });

  it('rejects a wrong check digit', () => {
    expect(isValidIranianNationalCode('0012345678')).toBe(false);
  });

  it('rejects repeated digits and wrong lengths', () => {
    expect(isValidIranianNationalCode('1111111111')).toBe(false);
    expect(isValidIranianNationalCode('12345')).toBe(false);
  });

  it('normalises to ten ASCII digits', () => {
    expect(normalizeNationalCode('۰۰۱۲۳۴۵۶۷۹')).toBe('0012345679');
  });
});

describe('iranian phone', () => {
  it('accepts canonical, local and international formats', () => {
    expect(isValidIranianPhone('09121234567')).toBe(true);
    expect(isValidIranianPhone('9121234567')).toBe(true);
    expect(isValidIranianPhone('+989121234567')).toBe(true);
    expect(isValidIranianPhone('00989121234567')).toBe(true);
  });

  it('rejects landline numbers and too short values', () => {
    expect(isValidIranianPhone('0212345678')).toBe(false);
    expect(isValidIranianPhone('0912123')).toBe(false);
  });

  it('normalises every accepted format to 09xxxxxxxxx', () => {
    expect(normalizeIranianPhone('+989121234567')).toBe('09121234567');
    expect(normalizeIranianPhone('00989121234567')).toBe('09121234567');
    expect(normalizeIranianPhone('9121234567')).toBe('09121234567');
    expect(normalizeIranianPhone('۰۹۱۲۱۲۳۴۵۶۷')).toBe('09121234567');
  });
});
