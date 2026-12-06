import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Client } from 'pg';
import { loadTestEnvironment, verifyTestDatabaseIdentity } from './test-environment';

describe('Additive personnel migration preservation', () => {
  it('preserves old profiles and reference rows exactly and initializes independent defaults without replacing data', async () => {
    const url = loadTestEnvironment();
    await verifyTestDatabaseIdentity(url);
    const client = new Client({ connectionString: url });
    await client.connect();
    const schema = `personnel_migration_${randomUUID().replaceAll('-', '')}`;
    try {
      await client.query('BEGIN');
      await client.query(`CREATE SCHEMA "${schema}"`);
      await client.query(`SET LOCAL search_path TO "${schema}", public`);
      for (const table of ['persons', 'companies', 'cities', 'units', 'positions', 'fields']) {
        await client.query(
          `CREATE TABLE "${schema}"."${table}" (LIKE public."${table}" INCLUDING ALL)`,
        );
        await client.query(`INSERT INTO "${schema}"."${table}" SELECT * FROM public."${table}"`);
      }
      const old = readFileSync(
        'prisma/migrations/20261206000000_identity_expand/migration.sql',
        'utf8',
      ).match(/CREATE TABLE personnel_profiles \([\s\S]*?\n\);/);
      if (!old) throw new Error('Predecessor personnel DDL not found');
      await client.query(old[0]);
      const person = await client.query<{ id: string }>('SELECT id FROM persons LIMIT 1');
      const company = await client.query<{ id: string }>('SELECT id FROM companies LIMIT 1');
      for (const deleted of [false, true])
        await client.query(
          "INSERT INTO personnel_profiles(id,person_id,company_id,personnel_code,created_at,updated_at,deleted_at) VALUES($1,$2,$3,$4,'2026-11-01T01:02:03.123456Z','2026-11-02T01:02:03.654321Z',CASE WHEN $5 THEN '2026-11-03T01:02:03.111222Z'::timestamptz ELSE NULL END)",
          [randomUUID(), person.rows[0]!.id, company.rows[0]!.id, randomUUID(), deleted],
        );
      const before = await client.query<{ payload: unknown }>(
        'SELECT jsonb_agg(to_jsonb(p) ORDER BY id) AS payload FROM personnel_profiles p',
      );
      const referenceBefore = await client.query<{ fingerprint: string }>(
        "SELECT md5(string_agg(payload,'|' ORDER BY payload)) AS fingerprint FROM (SELECT to_jsonb(t)::text payload FROM persons t UNION ALL SELECT to_jsonb(t)::text FROM companies t UNION ALL SELECT to_jsonb(t)::text FROM cities t UNION ALL SELECT to_jsonb(t)::text FROM units t UNION ALL SELECT to_jsonb(t)::text FROM positions t UNION ALL SELECT to_jsonb(t)::text FROM fields t) x",
      );
      await client.query(
        readFileSync('prisma/migrations/20261206010000_personnel_management/migration.sql', 'utf8'),
      );
      const after = await client.query<{ payload: unknown }>(
        "SELECT jsonb_agg(to_jsonb(p)-ARRAY['city_id','unit_id','position_id','field_id','status','organizational_status'] ORDER BY id) payload FROM personnel_profiles p",
      );
      expect(after.rows).toEqual(before.rows);
      const defaults = await client.query<{ valid: boolean }>(
        "SELECT bool_and(status='UNDER_REVIEW' AND organizational_status='UNDER_REVIEW' AND city_id IS NULL AND unit_id IS NULL AND position_id IS NULL AND field_id IS NULL) valid FROM personnel_profiles",
      );
      expect(defaults.rows).toEqual([{ valid: true }]);
      const referenceAfter = await client.query<{ fingerprint: string }>(
        "SELECT md5(string_agg(payload,'|' ORDER BY payload)) AS fingerprint FROM (SELECT to_jsonb(t)::text payload FROM persons t UNION ALL SELECT to_jsonb(t)::text FROM companies t UNION ALL SELECT to_jsonb(t)::text FROM cities t UNION ALL SELECT to_jsonb(t)::text FROM units t UNION ALL SELECT to_jsonb(t)::text FROM positions t UNION ALL SELECT to_jsonb(t)::text FROM fields t) x",
      );
      expect(referenceAfter.rows).toEqual(referenceBefore.rows);
      const constraints = await client.query<{ count: string }>(
        "SELECT count(*)::text FROM pg_constraint WHERE conrelid='personnel_profiles'::regclass AND contype='f' AND confdeltype='r'",
      );
      expect(constraints.rows).toEqual([{ count: '6' }]);
      const profilesBeforeCompanions = await client.query<{ payload: unknown }>(
        'SELECT jsonb_agg(to_jsonb(p) ORDER BY id) payload FROM personnel_profiles p',
      );
      await client.query(
        readFileSync('prisma/migrations/20261206020000_personnel_companions/migration.sql', 'utf8'),
      );
      expect(
        (
          await client.query<{ payload: unknown }>(
            'SELECT jsonb_agg(to_jsonb(p) ORDER BY id) payload FROM personnel_profiles p',
          )
        ).rows,
      ).toEqual(profilesBeforeCompanions.rows);
      const companionConstraints = await client.query<{ count: string }>(
        "SELECT count(*)::text FROM pg_constraint WHERE conrelid='personnel_companions'::regclass AND contype='f' AND confdeltype='r'",
      );
      expect(companionConstraints.rows).toEqual([{ count: '3' }]);
      const uniqueConstraints = await client.query<{ count: string }>(
        "SELECT count(*)::text FROM pg_constraint WHERE conrelid='personnel_companions'::regclass AND contype='u'",
      );
      expect(uniqueConstraints.rows).toEqual([{ count: '0' }]);
    } finally {
      await client.query('ROLLBACK');
      await client.end();
    }
  });
});
