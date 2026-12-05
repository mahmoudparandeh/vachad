import { assessLegacyIdentities, type LegacyIdentity } from './identity-validation';

function legacyIdentity(overrides: Partial<LegacyIdentity> = {}): LegacyIdentity {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    first_name: 'Test',
    last_name: 'Identity',
    national_code: '0012345679',
    phone: '09121234567',
    ...overrides,
  };
}

describe('legacy identity preflight', () => {
  it.each([
    [{ first_name: '' }, 'MISSING_NAME'],
    [{ last_name: '   ' }, 'MISSING_NAME'],
    [{ national_code: '' }, 'INVALID_NATIONAL_CODE'],
    [{ national_code: '۰۰۱۲۳۴۵۶۷۹' }, 'NONCANONICAL_NATIONAL_CODE'],
    [{ phone: '' }, 'INVALID_PHONE'],
    [{ phone: '+989121234567' }, 'NONCANONICAL_PHONE'],
  ] as const)('refuses missing or noncanonical legacy identity (%#)', (changes, reason) => {
    const row = legacyIdentity(changes);
    expect(assessLegacyIdentities([row])).toContainEqual({ id: row.id, reason });
  });
  it('reports an invalid national code by record ID without revealing its value', () => {
    const row = legacyIdentity({ national_code: '0000000000' });
    expect(assessLegacyIdentities([row])).toEqual([
      { id: row.id, reason: 'INVALID_NATIONAL_CODE' },
    ]);
  });

  it('reports both duplicate owners instead of merging identities', () => {
    const first = legacyIdentity();
    const second = legacyIdentity({ id: '00000000-0000-4000-8000-000000000002' });
    expect(assessLegacyIdentities([first, second])).toEqual([
      { id: first.id, reason: 'DUPLICATE_NATIONAL_CODE' },
      { id: second.id, reason: 'DUPLICATE_NATIONAL_CODE' },
      { id: first.id, reason: 'DUPLICATE_PHONE' },
      { id: second.id, reason: 'DUPLICATE_PHONE' },
    ]);
  });

  it('accepts a valid canonical identity without changing it', () => {
    const row = legacyIdentity();
    expect(assessLegacyIdentities([row])).toEqual([]);
    expect(row).toEqual(legacyIdentity());
  });
});
