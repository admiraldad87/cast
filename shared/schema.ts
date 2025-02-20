import { relations, InferModel } from "drizzle-orm";
import { pgTable, serial, text, timestamp, integer, boolean, numeric, json } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Define permissions table first since it's referenced by other tables
export const permissions = pgTable("permissions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(),
  adminAccess: boolean("admin_access").default(true),
  creatorAccess: boolean("creator_access").default(false),
  userAccess: boolean("user_access").default(false),
  guestAccess: boolean("guest_access").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Users table remains unchanged
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  email: text("email").notNull(),
  password: text("password").notNull(),
  isAdmin: boolean("is_admin").default(false),
  emailVerified: boolean("email_verified").default(false),
  verificationToken: text("verification_token"),
  verificationTokenExpiry: timestamp("verification_token_expiry"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tutorial System Tables
export const tutorialTemplates = pgTable("tutorial_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  rewardAmount: numeric("reward_amount", { precision: 10, scale: 2 }),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const tutorialPages = pgTable("tutorial_pages", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id").references(() => tutorialTemplates.id),
  pageNumber: integer("page_number").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  highlightElement: text("highlight_element"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const userTutorialProgress = pgTable("user_tutorial_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  templateId: integer("template_id").references(() => tutorialTemplates.id),
  currentPage: integer("current_page").default(0),
  completed: boolean("completed").default(false),
  rewardClaimed: boolean("reward_claimed").default(false),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Bass Coins tables with proper references to permissions
export const bassCoinsSettings = pgTable("bass_coins_settings", {
  id: serial("id").primaryKey(),
  maxDailyEarnings: numeric("max_daily_earnings", { precision: 10, scale: 2 }).notNull(),
  defaultFeatureReward: numeric("default_feature_reward", { precision: 10, scale: 2 }).default("1.00"),
  rewardMultiplier: numeric("reward_multiplier", { precision: 10, scale: 2 }).default("1.00"),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by").notNull().references(() => users.id),
});

export const bassCoinsFeatureRewards = pgTable("bass_coins_feature_rewards", {
  id: serial("id").primaryKey(),
  featureId: integer("feature_id").notNull().references(() => permissions.id),
  rewardAmount: numeric("reward_amount", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true),
  cooldownMinutes: integer("cooldown_minutes").default(0),
  dailyLimit: integer("daily_limit").default(0),
  weeklyLimit: integer("weekly_limit").default(0),
  monthlyLimit: integer("monthly_limit").default(0),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const bassCoinsTransactions = pgTable("bass_coins_transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  featureId: integer("feature_id").references(() => permissions.id),
  description: text("description").notNull(),
  transactionType: text("transaction_type").notNull(),
  grantedBy: integer("granted_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const bassCoinsLeaderboard = pgTable("bass_coins_leaderboard", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  totalEarned: numeric("total_earned", { precision: 10, scale: 2 }).notNull().default("0"),
  weeklyEarned: numeric("weekly_earned", { precision: 10, scale: 2 }).notNull().default("0"),
  monthlyEarned: numeric("monthly_earned", { precision: 10, scale: 2 }).notNull().default("0"),
  streak: integer("streak").notNull().default(0),
  lastEarnedAt: timestamp("last_earned_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const bassCoinsAchievements = pgTable("bass_coins_achievements", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  rewardAmount: numeric("reward_amount", { precision: 10, scale: 2 }).notNull(),
  requirement: json("requirement").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const userAchievements = pgTable("user_achievements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  achievementId: integer("achievement_id").notNull().references(() => bassCoinsAchievements.id),
  earnedAt: timestamp("earned_at").defaultNow(),
});

export const bassCoinsFeatureStats = pgTable("bass_coins_feature_stats", {
  id: serial("id").primaryKey(),
  featureId: integer("feature_id").notNull().references(() => permissions.id),
  totalAwarded: numeric("total_awarded", { precision: 10, scale: 2 }).notNull().default("0"),
  timesUsed: integer("times_used").notNull().default(0),
  uniqueUsers: integer("unique_users").notNull().default(0),
  lastUsedAt: timestamp("last_used_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  type: text("type").notNull(), // Add 'tutorial_reward' as a new type
  message: text("message").notNull(),
  metadata: json("metadata"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const bassCoinsFeatureRewardsRelations = relations(bassCoinsFeatureRewards, ({ one }) => ({
  feature: one(permissions, {
    fields: [bassCoinsFeatureRewards.featureId],
    references: [permissions.id],
  }),
}));

export const bassCoinsTransactionsRelations = relations(bassCoinsTransactions, ({ one }) => ({
  user: one(users, {
    fields: [bassCoinsTransactions.userId],
    references: [users.id],
  }),
  grantedByUser: one(users, {
    fields: [bassCoinsTransactions.grantedBy],
    references: [users.id],
  }),
}));

export const tutorialTemplatesRelations = relations(tutorialTemplates, ({ many, one }) => ({
  pages: many(tutorialPages),
  creator: one(users, {
    fields: [tutorialTemplates.createdBy],
    references: [users.id],
  }),
}));

export const tutorialPagesRelations = relations(tutorialPages, ({ one }) => ({
  template: one(tutorialTemplates, {
    fields: [tutorialPages.templateId],
    references: [tutorialTemplates.id],
  }),
}));

export const userTutorialProgressRelations = relations(userTutorialProgress, ({ one }) => ({
  user: one(users, {
    fields: [userTutorialProgress.userId],
    references: [users.id],
  }),
  template: one(tutorialTemplates, {
    fields: [userTutorialProgress.templateId],
    references: [tutorialTemplates.id],
  }),
}));


// Add siteSettings table definition
export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  maintenanceMode: boolean("maintenance_mode").default(false).notNull(),
  maintenanceMessage: text("maintenance_message").default("Site is under maintenance").notNull(),
  registrationEnabled: boolean("registration_enabled").default(true).notNull(),
  cacheEnabled: boolean("cache_enabled").default(true).notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by").references(() => users.id).notNull(),
});

// Add type definitions
export type SiteSettings = typeof siteSettings.$inferSelect;
export type InsertSiteSettings = typeof siteSettings.$inferInsert;

// Add schema
export const insertSiteSettingsSchema = createInsertSchema(siteSettings);
export const selectSiteSettingsSchema = createSelectSchema(siteSettings);

// Types
export type Permission = typeof permissions.$inferSelect;
export type InsertPermission = typeof permissions.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type TutorialTemplate = typeof tutorialTemplates.$inferSelect;
export type InsertTutorialTemplate = typeof tutorialTemplates.$inferInsert;
export type TutorialPage = typeof tutorialPages.$inferSelect;
export type InsertTutorialPage = typeof tutorialPages.$inferInsert;
export type UserTutorialProgress = typeof userTutorialProgress.$inferSelect;
export type InsertUserTutorialProgress = typeof userTutorialProgress.$inferInsert;
export type BassCoinsTransaction = typeof bassCoinsTransactions.$inferSelect;
export type InsertBassCoinsTransaction = typeof bassCoinsTransactions.$inferInsert;
export type BassCoinsSettings = InferModel<typeof bassCoinsSettings>;
export type BassCoinsFeatureReward = InferModel<typeof bassCoinsFeatureRewards>;
export type BassCoinsLeaderboard = InferModel<typeof bassCoinsLeaderboard>;
export type BassCoinsAchievement = InferModel<typeof bassCoinsAchievements>;
export type UserAchievement = InferModel<typeof userAchievements>;
export type BassCoinsFeatureStats = InferModel<typeof bassCoinsFeatureStats>;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// Schemas
export const insertBassCoinsTransactionSchema = createInsertSchema(bassCoinsTransactions);
export const insertBassCoinsFeatureRewardSchema = createInsertSchema(bassCoinsFeatureRewards);
export const insertBassCoinsAchievementSchema = createInsertSchema(bassCoinsAchievements);
export const insertTutorialTemplateSchema = createInsertSchema(tutorialTemplates).extend({
  rewardAmount: z.number().min(0).optional(),
});
export const insertTutorialPageSchema = createInsertSchema(tutorialPages);
export const insertUserTutorialProgressSchema = createInsertSchema(userTutorialProgress);
export const insertNotificationSchema = createInsertSchema(notifications);