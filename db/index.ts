import { drizzle } from 'drizzle-orm/neon-http';
import { neon, neonConfig } from '@neondatabase/serverless';
import * as schema from "@db/schema";

// Configure neon client
neonConfig.fetchConnectionCache = true;
const sql = neon(process.env.DATABASE_URL!);

// Create the database client
export const db = drizzle(sql, { schema });

// Test database connection
export async function checkDatabaseConnection() {
  try {
    await sql`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Database connection error:', error);
    return false;
  }
}