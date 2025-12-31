import 'dotenv/config';

import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from '@shared/schema';

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL must be set. Did you forget to provision a database?',
  );
}

// Disable SSL for local connections (including 0.0.0.0) regardless of NODE_ENV
const isLocalConnection = /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(connectionString);
const sslOptions = isLocalConnection
  ? false
  : { rejectUnauthorized: false };

// Create pool with proper SSL configuration
export const pool = new Pool({
  connectionString,
  ssl: sslOptions,
});

// Initialize Drizzle ORM with our schema
export const db = drizzle(pool, { schema });
