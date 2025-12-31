import pg from 'pg';

const { Pool } = pg;

async function checkLures() {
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

    const result = await client.query(`
      SELECT l.name, l.brand, l.type, ls.name as source_name
      FROM lures l
      LEFT JOIN lure_sources ls ON l.source_id = ls.id
      ORDER BY l.created_at DESC
      LIMIT 5
    `);

    console.log('Recent lures in database:');
    result.rows.forEach(row => {
      console.log(`- ${row.name} by ${row.brand} (${row.type}) from ${row.source_name}`);
    });

    await client.release();
  } finally {
    await pool.end();
  }
}

checkLures().catch(console.error);