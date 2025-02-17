<replit_final_file>
import { relations, InferModel } from "drizzle-orm";
import { pgTable, serial, text, timestamp, integer, boolean, numeric, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Menu schema
export const menuItems = pgTable("menu_items", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  url: text("url").notNull(),
  icon: text("icon"),
  menuType: text("menu_type", { enum: ["main", "header", "admin"] }).notNull().default("main"),
  menu_parent: integer("menu_parent").references(() => menuItems.id),
  order: integer("order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMenuItemSchema = createInsertSchema(menuItems, {
  label: z.string().min(1, "Label is required"),
  url: z.string().min(1, "URL is required"),
  icon: z.string().optional(),
  menuType: z.enum(["main", "header", "admin"]),
  menu_parent: z.number().nullable(),
  order: z.number().default(0),
  active: z.boolean().default(true),
});

export type MenuItem = InferModel<typeof menuItems>;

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
  userId: integer("user_id").notNull().references(() => users.id),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  featureId: integer("feature_id").references(() => permissions.id),
  description: text("description").notNull(),
  transactionType: text("transaction_type").notNull(), // 'earned', 'spent', 'awarded'
  grantedBy: integer("granted_by").references(() => users.id),
  metadata: json("metadata"),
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
  requirement: json("requirement").notNull(), // {type: 'balance'|'streak'|'transactions', value: number}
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

// Relations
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
  feature: one(permissions, {
    fields: [bassCoinsTransactions.featureId],
    references: [permissions.id],
  }),
  grantedByUser: one(users, {
    fields: [bassCoinsTransactions.grantedBy],
    references: [users.id],
  }),
}));

// Types and schemas
export type BassCoinsSettings = InferModel<typeof bassCoinsSettings>;
export type BassCoinsFeatureReward = InferModel<typeof bassCoinsFeatureRewards>;
export type BassCoinsTransaction = InferModel<typeof bassCoinsTransactions>;
export type BassCoinsLeaderboard = InferModel<typeof bassCoinsLeaderboard>;
export type BassCoinsAchievement = InferModel<typeof bassCoinsAchievements>;
export type UserAchievement = InferModel<typeof userAchievements>;
export type BassCoinsFeatureStats = InferModel<typeof bassCoinsFeatureStats>;

// Insert schemas
export const insertBassCoinsFeatureRewardSchema = createInsertSchema(bassCoinsFeatureRewards);
export const insertBassCoinsTransactionSchema = createInsertSchema(bassCoinsTransactions);
export const insertBassCoinsAchievementSchema = createInsertSchema(bassCoinsAchievements);