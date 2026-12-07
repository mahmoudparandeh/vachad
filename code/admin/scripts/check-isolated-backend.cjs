const { createRequire } = require('node:module');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const apiRequire = createRequire(resolve('../api/package.json'));
const env = apiRequire('dotenv').parse(readFileSync(resolve('../api/.env.test')));
const connectionString = env.TEST_DATABASE_URL || env.DATABASE_URL;
const url = new URL(connectionString);
if (!['localhost', '127.0.0.1'].includes(url.hostname) || url.port !== '55432' || url.pathname !== '/vachad_test') {
  throw new Error('Dedicated database isolation check failed');
}
const { Client } = apiRequire('pg');
(async () => {
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    const identity = await client.query('SELECT current_database() AS database, current_schema() AS schema');
    if (identity.rows[0]?.database !== 'vachad_test' || identity.rows[0]?.schema !== 'public') throw new Error('Database identity mismatch');
    const tables = await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('persons','users','user_roles','roles','permissions') ORDER BY table_name");
    console.log(JSON.stringify({ isolatedIdentityVerified: true, tables: tables.rows.map(row => row.table_name) }));
  } finally { await client.end(); }
})().catch(() => { console.error('Dedicated database read-only connection/schema check failed; no changes were made'); process.exitCode = 1; });
