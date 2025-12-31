import { drizzle as drizzleNode } from "drizzle-orm/node-postgres";
import pg from 'pg';
const { Pool } = pg;
import * as schema from "../shared/schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const isLocalConnection = /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(connectionString);
const sslOptions = isLocalConnection ? false : { rejectUnauthorized: false };

console.log('[DB] Using node-postgres driver only');
console.log('[DB] Connection string in use:', connectionString);
const pool = new Pool({ connectionString, ssl: sslOptions });

export const db = drizzleNode(pool, { schema });
