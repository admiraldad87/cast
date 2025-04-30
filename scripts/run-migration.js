// Run a database migration
import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function runMigration(migrationFile) {
  // Get the DATABASE_URL from environment variables
  const databaseUrl = process.env.DATABASE_URL;
  
  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is not set.');
    process.exit(1);
  }

  // Create a new Pool instance
  const pool = new Pool({
    connectionString: databaseUrl,
  });

  try {
    // Read the migration file
    const migrationPath = path.join(__dirname, '..', 'migrations', migrationFile);
    const migrationSql = fs.readFileSync(migrationPath, 'utf8');
    
    // Connect to the database
    const client = await pool.connect();
    
    try {
      // Start a transaction
      await client.query('BEGIN');
      
      // Execute the migration SQL
      console.log(`Executing migration: ${migrationFile}`);
      await client.query(migrationSql);
      
      // Commit the transaction
      await client.query('COMMIT');
      console.log('Migration completed successfully!');
    } catch (error) {
      // Rollback the transaction if an error occurs
      await client.query('ROLLBACK');
      console.error('Migration failed:', error);
      throw error;
    } finally {
      // Release the client back to the pool
      client.release();
    }
  } catch (error) {
    console.error('Error executing migration:', error);
    process.exit(1);
  } finally {
    // End the pool
    await pool.end();
  }
}

// Check if a migration file name was provided as a command-line argument
const migrationFile = process.argv[2];

if (!migrationFile) {
  console.error('Usage: node run-migration.js <migration-file>');
  process.exit(1);
}

// Run the migration
runMigration(migrationFile).catch(err => {
  console.error('Unhandled error:', err);
  process.exit(1);
});