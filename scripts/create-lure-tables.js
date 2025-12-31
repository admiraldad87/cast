import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createLureTables() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is not set.');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: databaseUrl,
  });

  try {
    const sqlPath = path.join(__dirname, 'create-lure-tables.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    const client = await pool.connect();

    try {
      console.log('Creating lure tables...');
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('COMMIT');
      console.log('Lure tables created successfully!');
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Failed to create lure tables:', error);
      throw error;
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

createLureTables().catch(console.error);