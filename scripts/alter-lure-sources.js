import pg from 'pg';

const { Pool } = pg;

async function alterLureSourcesTable() {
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

    const alterStatements = [
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS base_url TEXT`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS api_key TEXT`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS api_secret TEXT`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active'`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS last_sync TIMESTAMP`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS success_rate DECIMAL(5,2) DEFAULT 0`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS total_requests INTEGER DEFAULT 0`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS successful_requests INTEGER DEFAULT 0`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS rate_limit INTEGER DEFAULT 100`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS is_enabled BOOLEAN DEFAULT true`,
      `ALTER TABLE lure_sources ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW()`,
      `UPDATE lure_sources SET base_url = 'https://www.basspro.com' WHERE name = 'Bass Pro Shops'`,
      `UPDATE lure_sources SET base_url = 'https://www.cabelas.com' WHERE name = 'Cabela''s'`
    ];

    console.log('Altering lure_sources table...');

    for (const statement of alterStatements) {
      try {
        await client.query(statement);
        console.log('✓ Executed:', statement.substring(0, 50) + '...');
      } catch (error) {
        console.log('⚠ Failed:', error.message);
      }
    }

    // Check final structure
    const columns = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_name = 'lure_sources'
      ORDER BY column_name
    `);

    console.log('Final columns:', columns.rows.map(r => r.column_name));

    await client.release();
  } finally {
    await pool.end();
  }
}

alterLureSourcesTable().catch(console.error);