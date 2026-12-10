import { validNationalCode } from './national-code';
describe('National code validation', () => {
  it('accepts a valid check digit', () => expect(validNationalCode('0012345679')).toBe(true));
  it('rejects a wrong check digit', () => expect(validNationalCode('0012345678')).toBe(false));
  it('rejects a repeated digit', () => expect(validNationalCode('1111111111')).toBe(false));
  it('normalizes Persian digits', () => expect(validNationalCode('۰۰۱۲۳۴۵۶۷۹')).toBe(true));
});
