import { IsArrayPipe } from './is-array.pipe';

describe('IsArrayPipe', () => {
  const pipe = new IsArrayPipe();

  it('create an instance', () => {
    expect(pipe).toBeTruthy();
  });
  it('should return true when value is an array', () => {
    const result = pipe.transform([1, 2, 3]);
    expect(result).toBe(true);
  });

  it('should return false when value is not an array', () => {
    const result = pipe.transform('not an array');
    expect(result).toBe(false);
  });

  it('should return false when value is null', () => {
    const result = pipe.transform(null);
    expect(result).toBe(false);
  });

  it('should return false when value is undefined', () => {
    const result = pipe.transform(undefined);
    expect(result).toBe(false);
  });

  it('should return true for an empty array', () => {
    const result = pipe.transform([]);
    expect(result).toBe(true);
  });
});
