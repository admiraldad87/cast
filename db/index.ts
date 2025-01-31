
import { drizzle } from 'drizzle-orm/neon-http';
import { neon, neonConfig } from '@neondatabase/serverless';
import * as schema from "@db/schema";

// Configure neon client
neonConfig.fetchConnectionCache = true;

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL environment variable is not set');
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);

// Create the database client
export const db = drizzle(sql, { schema });

// Test database connection
export async function checkDatabaseConnection() {
  try {
    console.log('Attempting database connection...');
    const result = await sql`SELECT 1`;
    console.log('Database connection successful:', result);
    return true;
  } catch (error) {
    console.error('Database connection error:', error);
    console.error('Database URL format:', process.env.DATABASE_URL?.replace(/:[^:@]+@/, ':****@'));
    return false;
  }
}

// Call connection check immediately
checkDatabaseConnection().then(connected => {
  if (!connected) {
    console.error('Initial database connection failed');
  }
});
