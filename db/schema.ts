import { 
  pgTable, 
  text, 
  serial, 
  timestamp, 
  boolean,
  integer,
  jsonb
} from "drizzle-orm/pg-core";
import { relations } from 'drizzle-orm';
import { createInsertSchema, createSelectSchema } from "drizzle-zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").unique().notNull(),
  password: text("password").notNull(),
  email: text("email").unique().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  isAdmin: boolean("is_admin").default(false)
});

export const creators = pgTable("creators", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  socialLinks: text("social_links"),
  userId: integer("user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow()
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").unique().notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow()
});

export const casts = pgTable("casts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  description: text("description"),
  thumbnailUrl: text("thumbnail_url"),
  creatorId: integer("creator_id").references(() => creators.id),
  userId: integer("user_id").references(() => users.id),
  categoryId: integer("category_id").references(() => categories.id),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow(),
  likes: integer("likes").default(0)
});

export const creatorRelations = relations(creators, ({ one }) => ({
  user: one(users, {
    fields: [creators.userId],
    references: [users.id],
  }),
}));

export const castsRelations = relations(casts, ({ one }) => ({
  creator: one(creators, {
    fields: [casts.creatorId],
    references: [creators.id],
  }),
  user: one(users, {
    fields: [casts.userId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [casts.categoryId],
    references: [categories.id],
  }),
}));

// Schema validation
export const insertUserSchema = createInsertSchema(users);
export const selectUserSchema = createSelectSchema(users);
export const insertCastSchema = createInsertSchema(casts);
export const selectCastSchema = createSelectSchema(casts);
export const insertCreatorSchema = createInsertSchema(creators);
export const selectCreatorSchema = createSelectSchema(creators);
export const insertCategorySchema = createInsertSchema(categories);
export const selectCategorySchema = createSelectSchema(categories);

// Types
export type User = typeof users.$inferSelect;
export type Cast = typeof casts.$inferSelect;
export type Creator = typeof creators.$inferSelect;
export type Category = typeof categories.$inferSelect;