import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { drizzle as drizzleSQLite } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import * as schema from "@db/schema";
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Enable connection pooling for Neon
neonConfig.fetchConnectionCache = true;

// Initialize SQLite database
const initializeSQLite = async () => {
  console.log('Initializing SQLite fallback database...');

  // Ensure data directory exists
  const dataDir = path.join(__dirname, '../data');
  await fs.mkdir(dataDir, { recursive: true });

  const sqlite = new Database(path.join(dataDir, 'fallback.db'));
  const db = drizzleSQLite(sqlite, { schema });

  // Ensure the SQLite database is properly initialized with schema
  try {
    migrate(db, { migrationsFolder: path.join(__dirname, '../migrations') });
  } catch (error) {
    console.error('Failed to migrate SQLite database:', error);
  }

  return db;
};

// Test Neon connection
const testNeonConnection = async (sql: any) => {
  try {
    await sql`SELECT 1`;
    return true;
  } catch (error: any) {
    console.error('Neon connection test failed:', error);
    return false;
  }
};

// Initialize database with fallback
export const initializeDatabase = async () => {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set");
  }

  try {
    console.log('Attempting to connect to Neon...');
    const sql = neon(process.env.DATABASE_URL);

    // Test the connection
    const isNeonAvailable = await testNeonConnection(sql);

    if (isNeonAvailable) {
      console.log('Successfully connected to Neon database');
      return {
        db: drizzle(sql, { schema }),
        type: 'neon' as const,
        sql
      };
    }

    console.warn('Neon database unavailable, falling back to SQLite');
    return {
      db: await initializeSQLite(),
      type: 'sqlite' as const
    };

  } catch (error) {
    console.error('Failed to connect to Neon, using SQLite fallback:', error);
    return {
      db: await initializeSQLite(),
      type: 'sqlite' as const
    };
  }
};

// Export types for TypeScript
export type DatabaseConnection = Awaited<ReturnType<typeof initializeDatabase>>;