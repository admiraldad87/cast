#!/usr/bin/env node
const pg = require('pg');

async function main() {
  const id = process.argv[2];
  if (!id) {
    console.error('Usage: node scripts/inspect-report.cjs <reportId>');
    process.exit(2);
  }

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
    const res = await client.query('SELECT report_id, bugs_found, report_data FROM testing_reports WHERE report_id = $1 LIMIT 1', [id]);
    if (res.rowCount === 0) {
      console.error('Report not found:', id);
      await client.end();
      process.exit(1);
    }
    const row = res.rows[0];
    console.log('report_id:', row.report_id);
    console.log('bugs_found column:', row.bugs_found);
    console.log('report_data keys:', Object.keys(row.report_data || {}).slice(0,50));
    const bugs = row.report_data?.bugs || row.report_data?.detailedBugs || row.report_data?.detailed_bugs || null;
    console.log('bugs array present:', Array.isArray(bugs));
    if (Array.isArray(bugs)) console.log('bugs length:', bugs.length);
    console.log('sample bug keys:', bugs && bugs.length ? Object.keys(bugs[0]).slice(0,20) : 'none');
    await client.end();
  } catch (err) {
    console.error('Error:', err);
    try { await client.end(); } catch (e) {}
    process.exit(1);
  }
}

main();
