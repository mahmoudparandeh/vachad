import { set } from 'date-fns';

export const mapEnumToSelectOptions = <T extends Record<string, string | number>, K extends T[keyof T] = T[keyof T]>(enumType: T, excludedValues?: K[]) =>
  Object.keys(enumType)
    .filter(key => isNaN(Number(key)))
    .filter(key => !excludedValues?.includes(enumType[key as keyof T] as K))
    .map(key => ({ label: key.replace(/([a-z])([A-Z])/g, '$1 $2').trim(), value: enumType[key as keyof T] }));

export const convertToUTC = (date: Date): Date => {
  const local = set(date, { hours: 0, minutes: 0, seconds: 0, milliseconds: 0 });
  return new Date(Date.UTC(local.getFullYear(), local.getMonth(), local.getDate()));
};

export const formatterNumber = (value: number): string => {
  if (value == null) return '';
  const [integer, decimal] = value.toString().split('.');
  const formatted = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decimal != null ? `${formatted}.${decimal}` : formatted;
};
export const parserNumber = (value: string): number => parseFloat(value?.replace(/\$\s?|(,*)/g, ''));

export const persianDate = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
  year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date()).replaceAll('/', '-');
