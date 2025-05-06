
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";
import * as fs from 'fs';
import * as path from 'path';

neonConfig.webSocketConstructor = ws;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Create SSL options based on environment
const sslOptions = process.env.NODE_ENV === 'production' 
  ? { rejectUnauthorized: false } 
  : false;

// Create pool with proper SSL configuration
export const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  ssl: sslOptions
});

// Initialize Drizzle ORM with our schema
export const db = drizzle({ client: pool, schema });

// Function to check database schema and make essential fixes
export async function validateDatabaseSchema() {
  try {
    console.log('Validating database schema...');
    
    // Check if users table has updated_at column
    const columnCheckResult = await db.execute(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'updated_at'
    `);
    
    if (!columnCheckResult.rows || columnCheckResult.rows.length === 0) {
      console.log('Adding missing updated_at column to users table...');
      
      try {
        await db.execute(`
          ALTER TABLE users 
          ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        `);
        console.log('Successfully added updated_at column to users table');
        
        // Create log entry
        const logMessage = `[${new Date().toISOString()}] Added missing updated_at column to users table\n`;
        fs.appendFileSync(path.join(process.cwd(), 'db-fixes.log'), logMessage);
      } catch (error) {
        console.error('Error adding updated_at column:', error);
        // Continue anyway, as our code handles this scenario
      }
    } else {
      console.log('Required columns exist in database schema');
    }
  } catch (error) {
    console.error('Error during database schema validation:', error);
  }
}

// Run validation immediately, but don't block startup
validateDatabaseSchema().catch(err => {
  console.error('Unhandled error in schema validation:', err);
});
