const { createRequire } = require('node:module');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const apiRequire = createRequire(resolve('../api/package.json'));
const env = apiRequire('dotenv').parse(readFileSync(resolve('../api/.env.test')));
const connectionString = env.TEST_DATABASE_URL || env.DATABASE_URL;
const url = new URL(connectionString);
if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.port !== '55432' || url.pathname !== '/vachad_test') throw new Error('Dedicated database required');
const { Client } = apiRequire('pg');
(async () => {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    const identity = await client.query('SELECT current_database() AS database');
    if (identity.rows[0]?.database !== 'vachad_test') throw new Error('Isolation mismatch');
    await client.query('BEGIN');
    // This namespace is reserved to the frontend verification harness. Never reset tables.
    const pattern = 'fe-isolated-%';
    for (const query of [
      'DELETE FROM personnel_companions WHERE person_id IN (SELECT id FROM persons WHERE last_name LIKE $1)',
      'DELETE FROM personnel_profiles WHERE person_id IN (SELECT id FROM persons WHERE last_name LIKE $1)',
      'DELETE FROM companies WHERE name LIKE $1',
      'DELETE FROM cities WHERE name LIKE $1',
      'DELETE FROM users WHERE person_id IN (SELECT id FROM persons WHERE last_name LIKE $1)',
      'DELETE FROM persons WHERE last_name LIKE $1',
      'DELETE FROM roles WHERE slug LIKE $1',
    ]) await client.query(query, [pattern]);
    await client.query('COMMIT');
    console.log('Only orphaned frontend harness fixtures removed from vachad_test; sessions revoked by user deletion.');
  } catch { await client.query('ROLLBACK'); console.error('Isolated harness cleanup failed; transaction rolled back'); process.exitCode = 1; }
  finally { await client.end(); }
})();
