import pg from 'pg';

const { Pool } = pg;

async function checkSources() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error('DATABASE_URL not set');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: databaseUrl,
  });

  try {
    const client = await pool.connect();

    // Check source statuses
    const sources = await client.query(`
      SELECT name, status, last_sync, success_rate, total_requests, successful_requests
      FROM lure_sources
      ORDER BY name
    `);

    console.log('Source statuses:');
    sources.rows.forEach(row => {
      console.log(`- ${row.name}: ${row.status} (${row.success_rate}% success, ${row.successful_requests}/${row.total_requests} requests)`);
    });

    // Check recent API logs
    const logs = await client.query(`
      SELECT s.name as source_name, l.error_message, l.created_at
      FROM source_api_logs l
      LEFT JOIN lure_sources s ON l.source_id = s.id
      WHERE l.error_message IS NOT NULL
      ORDER BY l.created_at DESC
      LIMIT 3
    `);

    console.log('\nRecent error logs:');
    logs.rows.forEach(row => {
      console.log(`- ${row.source_name}: ${row.error_message} (${row.created_at})`);
    });

    await client.release();
  } finally {
    await pool.end();
  }
}

checkSources().catch(console.error);