import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzleNode } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import ws from "ws";
import * as schema from "@db/schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

const isLocalConnection = /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(connectionString);

export const db = isLocalConnection
  ? (() => {
      console.log('[DB] Using local PostgreSQL driver');
      const pool = new Pool({ connectionString, ssl: false });
      return drizzleNode(pool, { schema });
    })()
  : (() => {
      console.log('[DB] Using Neon serverless driver');
      return drizzleNeon(connectionString, { schema, ws });
    })();
