import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  assertPreserved,
  PRESERVED_TABLES,
  validateCutoff,
  validateTarget,
  type IdentitySnapshot,
} from './identity-deployment';

function snapshot(): IdentitySnapshot {
  return Object.fromEntries(
    PRESERVED_TABLES.map((table) => [
      table,
      { count: 1, digest: 'original', rows: [{ id: 'fixture-id', hash: 'original' }] },
    ]),
  );
}
describe('identity deployment safety', () => {
  it('keeps reference hierarchies unchanged apart from the personnel reverse relation', () => {
    const previous = execFileSync('git', [
      'show',
      'f07a364:code/api/prisma/schema.prisma',
    ]).toString('utf8');
    const current = readFileSync('prisma/schema.prisma', 'utf8');
    const blocks = (text: string) =>
      [
        ...text
          .replace(/\r\n/g, '\n')
          .matchAll(/^model (?:City|Unit|Position|Field) \{[\s\S]*?^\}/gm),
      ].map((match) =>
        match[0]
          .replace(
            /^\s*(?:personnelProfiles\s+PersonnelProfile|personnelCompanions\s+PersonnelCompanion)\[\]\r?\n/gm,
            '',
          )
          .replace(/[ \t]+/g, ' '),
      );
    expect(blocks(current)).toHaveLength(4);
    expect(blocks(current)).toEqual(blocks(previous));
  });
  it.each([
    'postgresql://test@localhost:55432/vachad',
    'postgresql://test@remote:55432/vachad_test',
    'postgresql://test@localhost:55432/vachad_test?options=unsafe',
  ])('rejects an unsafe isolated target (%#)', (url) => {
    expect(() => validateTarget(url, 'isolated')).toThrow('target refused');
  });
  it('permits an explicitly named, dedicated preservation-test database', () => {
    expect(
      validateTarget(
        'postgresql://test@localhost:55432/vachad_identity_test_0123456789abcdef',
        'isolated',
      ).pathname,
    ).toBe('/vachad_identity_test_0123456789abcdef');
  });
  it('reports only IDs when a preserved row changes', () => {
    const before = snapshot();
    const after = snapshot();
    after.users = { count: 1, digest: 'changed', rows: [{ id: 'fixture-id', hash: 'changed' }] };
    expect(() => assertPreserved(before, after)).toThrow('ROW_PRESERVATION_MISMATCH');
    expect(() => assertPreserved(before, after)).toThrow('fixture-id');
  });
  it('refuses a future or noncanonical cutoff', () => {
    expect(() => validateCutoff('2099-01-01T00:00:00.000Z')).toThrow();
    expect(() => validateCutoff('2026-01-01')).toThrow();
  });
  it('keeps the guarded contract in the main history and preserves all six historical SQL checksums', () => {
    const folders = readdirSync('prisma/migrations').filter((name) => /^2026120[45]/.test(name));
    expect(folders).toHaveLength(6);
    expect(readdirSync('prisma/migrations')).toContain('20261206002000_identity_contract');
    for (const name of folders) {
      const path = `code/api/prisma/migrations/${name}/migration.sql`;
      const previous = execFileSync('git', ['show', `f07a364:${path}`]);
      const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
      expect(hash(readFileSync(`prisma/migrations/${name}/migration.sql`))).toBe(hash(previous));
    }
  });
  it.each([
    [
      '20261206002000_identity_contract',
      'e65537965a05fa41d82c305b6d7b24b4b6da6ad2eae1249d9957085c438f44c1',
    ],
    [
      '20261207000000_multi_role_expand',
      '65caf514073119334551ada16338d867d35c3ad10150a5d8bfd505fbf3fd108d',
    ],
    [
      '20261207001000_multi_role_backfill',
      'a57b51670670a14d35aa8beec69a3ae0d2f888dc335fc5397beef3def0ad6ced',
    ],
    [
      '20261207002000_multi_role_contract',
      'b0f1593803f462e44748338f5d41c2136e39102f7b52cc8e374e0865c4d1e641',
    ],
  ])('preserves the exact bytes of relocated migration %s', (name, checksum) => {
    expect(
      createHash('sha256')
        .update(readFileSync(`prisma/migrations/${name}/migration.sql`))
        .digest('hex'),
    ).toBe(checksum);
  });
});
