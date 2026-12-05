export interface LegacyIdentity {
  id: string;
  first_name: string;
  last_name: string;
  national_code: string;
  phone: string;
}

export interface IdentityConflict {
  id: string;
  reason: string;
}

export function assessLegacyIdentities(rows: LegacyIdentity[]): IdentityConflict[] {
  const conflicts: IdentityConflict[] = [];
  const codes = new Map<string, string[]>();
  const phones = new Map<string, string[]>();
  for (const row of rows) {
    const add = (reason: string) => conflicts.push({ id: row.id, reason });
    if (!row.first_name?.trim() || !row.last_name?.trim()) add('MISSING_NAME');
    if (!isValidIranianNationalCode(row.national_code)) add('INVALID_NATIONAL_CODE');
    else if (normalizeNationalCode(row.national_code) !== row.national_code)
      add('NONCANONICAL_NATIONAL_CODE');
    if (!isValidIranianPhone(row.phone)) add('INVALID_PHONE');
    else if (normalizeIranianPhone(row.phone) !== row.phone) add('NONCANONICAL_PHONE');
    const code = normalizeNationalCode(row.national_code ?? '');
    const phone = normalizeIranianPhone(row.phone ?? '');
    codes.set(code, [...(codes.get(code) ?? []), row.id]);
    phones.set(phone, [...(phones.get(phone) ?? []), row.id]);
  }
  for (const [reason, groups] of [
    ['DUPLICATE_NATIONAL_CODE', codes],
    ['DUPLICATE_PHONE', phones],
  ] as const)
    for (const ids of groups.values())
      if (ids.length > 1) for (const id of ids) conflicts.push({ id, reason });
  return conflicts;
}
import { isValidIranianNationalCode, normalizeNationalCode } from '../common/utils/national-code';
import { isValidIranianPhone, normalizeIranianPhone } from '../common/utils/phone';
