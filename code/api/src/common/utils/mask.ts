/**
 * Masks sensitive identifiers before they leave the API.
 *
 * The goal is that an operator can recognise a record while a leaked response
 * does not expose the full phone number or national code. Both helpers keep a
 * stable prefix/suffix so the result is still searchable by humans.
 */

export function maskPhone(value: string): string {
  if (value.length <= 4) {
    return '*'.repeat(value.length);
  }
  if (value.length <= 8) {
    const visible = 2;
    return `${value.slice(0, visible)}${'*'.repeat(value.length - visible * 2)}${value.slice(-visible)}`;
  }
  const visible = 4;
  return `${value.slice(0, visible)}${'*'.repeat(value.length - visible * 2)}${value.slice(-visible)}`;
}

export function maskNationalCode(value: string): string {
  if (value.length <= 4) {
    return '*'.repeat(value.length);
  }
  const prefix = 3;
  const suffix = 4;
  const hiddenLength = Math.max(value.length - prefix - suffix, 0);
  return `${value.slice(0, prefix)}${'*'.repeat(hiddenLength)}${value.slice(-suffix)}`;
}
