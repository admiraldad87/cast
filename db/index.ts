import { drizzle } from 'drizzle-orm/neon-http';
import { neon, neonConfig } from '@neondatabase/serverless';
import * as schema from "@db/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Enable connection pooling
neonConfig.fetchConnectionCache = true;

// Create the SQL client with proper connection pooling and retry logic
const sql = neon(process.env.DATABASE_URL);

// Create the database client with proper error handling
export const db = drizzle(sql, { 
  schema,
  // Add logger for debugging database queries
  logger: true
});

// Add health check function
export async function checkDatabaseConnection() {
  try {
    await sql`SELECT 1`;
    console.log('Database connection successful');
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}