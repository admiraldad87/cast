import pg from 'pg';

const { Pool } = pg;

async function testInsert() {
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

    // Try to insert directly with snake_case
    try {
      await client.query(`
        INSERT INTO lure_sources (name, base_url, status)
        VALUES ('Test', 'https://test.com', 'active')
      `);
      console.log('Direct insert with base_url worked');
    } catch (error) {
      console.log('Direct insert failed:', error.message);
    }

    // Check columns
    const columns = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'lure_sources'
      ORDER BY column_name
    `);

    console.log('Columns in lure_sources:', columns.rows.map(r => r.column_name));

    await client.release();
  } finally {
    await pool.end();
  }
}

testInsert().catch(console.error);