import { drizzle } from "drizzle-orm/neon-serverless";
import { neon } from "@neondatabase/serverless";
import * as schema from "@db/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Create the SQL client with the correct configuration
const sql = neon(process.env.DATABASE_URL);

// Create the database client with the correct configuration
export const db = drizzle(sql, { schema });