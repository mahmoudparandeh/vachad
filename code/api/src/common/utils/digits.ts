const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/**
 * Converts Persian/Arabic-Indic digits to ASCII digits and removes every
 * non-digit character. Centralised because phone and national code input can
 * arrive from keyboards that produce different code points.
 */
export function toLatinDigits(value: string): string {
  let result = '';
  for (const character of value) {
    const persianIndex = PERSIAN_DIGITS.indexOf(character);
    const arabicIndex = ARABIC_DIGITS.indexOf(character);
    if (persianIndex >= 0) {
      result += String(persianIndex);
    } else if (arabicIndex >= 0) {
      result += String(arabicIndex);
    } else if (character >= '0' && character <= '9') {
      result += character;
    }
  }
  return result;
}
