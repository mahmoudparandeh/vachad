import { maskNationalCode, maskPhone } from './mask';

describe('mask utils', () => {
  it('keeps the first and last four characters of a normal phone number', () => {
    expect(maskPhone('09121234567')).toBe('0912***4567');
  });

  it('masks short phone numbers without exposing digits in the middle', () => {
    expect(maskPhone('123456')).toBe('12**56');
    expect(maskPhone('1234')).toBe('****');
  });

  it('keeps the first three and last four digits of a national code', () => {
    expect(maskNationalCode('0012345679')).toBe('001***5679');
  });

  it('fully masks very short national codes', () => {
    expect(maskNationalCode('1234')).toBe('****');
  });
});
