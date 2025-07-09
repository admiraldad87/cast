import { pgTable, serial, varchar, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// 301 Redirects table for URL management
export const redirects = pgTable('redirects', {
  id: serial('id').primaryKey(),
  fromPath: varchar('from_path', { length: 500 }).notNull().unique(),
  toPath: varchar('to_path', { length: 500 }).notNull(),
  statusCode: integer('status_code').notNull().default(301), // 301, 302, 307, 308
  isActive: boolean('is_active').notNull().default(true),
  description: varchar('description', { length: 1000 }),
  clickCount: integer('click_count').notNull().default(0),
  createdBy: integer('created_by'), // user_id who created the redirect
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Zod schemas for validation
export const insertRedirectSchema = createInsertSchema(redirects).omit({
  id: true,
  clickCount: true,
  createdAt: true,
  updatedAt: true
}).extend({
  fromPath: z.string().min(1, "From path is required").max(500),
  toPath: z.string().min(1, "To path is required").max(500),
  statusCode: z.number().int().min(301).max(308).default(301),
  description: z.string().max(1000).optional(),
});

export const selectRedirectSchema = createSelectSchema(redirects);

// Types
export type Redirect = typeof redirects.$inferSelect;
export type InsertRedirect = z.infer<typeof insertRedirectSchema>;
export type NewRedirect = typeof redirects.$inferInsert;