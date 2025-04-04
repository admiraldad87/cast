import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "@db/schema";
import * as relations from "@db/relations";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Merge schema and relations
const mergedSchema = { ...schema, ...relations };

export const db = drizzle({
  connection: process.env.DATABASE_URL,
  schema: mergedSchema,
  ws: ws,
});
