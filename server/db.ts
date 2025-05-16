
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

// Create pool with proper SSL configuration and configure connection limits
export const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  ssl: sslOptions,
  // Add connection pooling settings to help with rate limiting
  max: process.env.NODE_ENV === 'production' ? 20 : 5,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000
});

// Initialize Drizzle ORM with our schema
export const db = drizzle({ client: pool, schema });

// Function to check database schema and make essential fixes
export async function validateDatabaseSchema() {
  try {
    console.log('Validating database schema...');
    
    // Define all the required columns that should be in the users table
    const requiredColumns = [
      { name: 'updated_at', type: 'TIMESTAMP WITH TIME ZONE', default: 'NOW()' },
      { name: 'role', type: 'TEXT', default: "'user'" },
      { name: 'first_collection_bonus_received', type: 'BOOLEAN', default: 'false' },
      { name: 'phone_number', type: 'TEXT', default: 'NULL' },
      { name: 'phone_verified', type: 'BOOLEAN', default: 'false' },
      { name: 'tiktok_id', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_username', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_access_token', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_refresh_token', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_profile_url', type: 'TEXT', default: 'NULL' },
      { name: 'tiktok_verified', type: 'BOOLEAN', default: 'false' },
      { name: 'google_id', type: 'TEXT', default: 'NULL' },
      { name: 'google_profile_url', type: 'TEXT', default: 'NULL' },
      { name: 'facebook_id', type: 'TEXT', default: 'NULL' },
      { name: 'facebook_profile_url', type: 'TEXT', default: 'NULL' },
      { name: 'memos', type: 'TEXT', default: 'NULL' },
      { name: 'theme_id', type: 'INTEGER', default: 'NULL' },
      { name: 'exclude_from_leaderboard', type: 'BOOLEAN', default: 'false' },
    ];
    
    // Get existing columns in the users table using retry helper
    const columnCheckResult = await executeQueryWithRetry(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users'
    `);
    
    if (!columnCheckResult.rows) {
      console.error('Unable to check existing columns in users table');
      return;
    }
    
    const existingColumns = columnCheckResult.rows.map(row => row.column_name);
    console.log(`Existing columns in users table: ${existingColumns.join(', ')}`);
    
    let columnsAdded = 0;
    
    // Check each required column and add if missing
    for (const column of requiredColumns) {
      if (!existingColumns.includes(column.name)) {
        console.log(`Missing column '${column.name}' detected. Adding it now...`);
        
        try {
          await db.execute(`
            ALTER TABLE users 
            ADD COLUMN ${column.name} ${column.type} DEFAULT ${column.default}
          `);
          console.log(`Successfully added ${column.name} column to users table`);
          columnsAdded++;
          
          // Create log entry
          const logMessage = `[${new Date().toISOString()}] Added missing ${column.name} column to users table\n`;
          fs.appendFileSync(path.join(process.cwd(), 'db-fixes.log'), logMessage);
        } catch (error) {
          console.error(`Error adding ${column.name} column:`, error);
          // Continue anyway, as our code handles this scenario
        }
      }
    }
    
    // If any columns were missing and we fixed them, also fix any users with NULL role
    if (columnsAdded > 0 && existingColumns.includes('role')) {
      console.log('Fixing users with NULL role values...');
      try {
        const result = await db.execute(`
          UPDATE users
          SET role = 'user'
          WHERE role IS NULL
        `);
        console.log(`Fixed role field for ${result.rowCount || 0} users`);
      } catch (error) {
        console.error('Error fixing roles:', error);
      }
    }
    
    if (columnsAdded === 0) {
      console.log('All required columns exist in database schema');
    } else {
      console.log(`Added ${columnsAdded} missing columns to the users table`);
    }
  } catch (error) {
    console.error('Error during database schema validation:', error);
  }
}

// Helper function to run a query with retry logic for rate limiting
async function executeQueryWithRetry(query: string, maxRetries = 3): Promise<any> {
  let retries = 0;
  let lastError: unknown;
  
  while (retries <= maxRetries) {
    try {
      // Use pool.query directly to avoid Drizzle's type checking
      return await pool.query(query);
    } catch (error) {
      lastError = error;
      const errorMsg = error instanceof Error ? error.message : String(error);
      if (errorMsg.includes('rate limit')) {
        retries++;
        // If we haven't reached max retries, wait and try again
        if (retries <= maxRetries) {
          const delay = Math.pow(2, retries) * 1000; // Exponential backoff: 2s, 4s, 8s
          console.log(`Rate limit hit, retrying in ${delay}ms (attempt ${retries}/${maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
      }
      // For non-rate limit errors or if we've exhausted retries
      throw error;
    }
  }
  throw lastError;
}

// Modify validateDatabaseSchema to use the retry function
// This will be a separate process so we don't block startup
const isDevEnvironment = process.env.NODE_ENV !== 'production';

// In development, delay validation to avoid startup rate limits
const validationDelay = isDevEnvironment ? 5000 : 0;

setTimeout(() => {
  validateDatabaseSchema()
    .then(() => console.log('Schema validation completed successfully'))
    .catch(err => console.error('Unhandled error in schema validation:', err));
}, validationDelay);
