#!/usr/bin/env node
const pg = require('pg');

async function main() {
  const connectionString = process.env.DATABASE_URL || null;
  const clientConfig = connectionString
    ? { connectionString }
    : {
        host: process.env.PGHOST || 'localhost',
        port: parseInt(process.env.PGPORT || '5432', 10),
        database: process.env.PGDATABASE || 'ourcasts',
        user: process.env.PGUSER || 'ourcasts',
        password: process.env.PGPASSWORD || 'QWasZX123!'
      };

  const client = new pg.Client(clientConfig);
  try {
    await client.connect();
    const res = await client.query('SELECT report_id, report_data FROM testing_reports');
    let total = 0, fixed = 0, open = 0;
    for (const row of res.rows) {
      const data = row.report_data || {};
      const bugs = data.bugs || [];
      total += bugs.length;
      for (const b of bugs) {
        if (b.status === 'fixed' || b.status === 'patched') fixed++;
        else open++;
      }
    }
    console.log('Reports:', res.rowCount, 'TotalBugs:', total, 'Fixed:', fixed, 'Open:', open);
    await client.end();
  } catch (err) {
    console.error('Error querying DB:', err);
    try { await client.end(); } catch(e){}
    process.exit(1);
  }
}

main();
