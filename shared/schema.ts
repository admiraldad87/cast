import { relations, InferModel } from "drizzle-orm";
import { pgTable, serial, text, timestamp, integer, boolean, numeric, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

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

// Add Tutorial related tables
export const tutorials = pgTable("tutorials", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  icon: text("icon"),
  totalReward: numeric("total_reward", { precision: 10, scale: 2 }).default("0"),
  requiredRole: text("required_role").default("user"),
  status: text("status").default("draft"),
  isOnboarding: boolean("is_onboarding").default(false),
  autoStart: boolean("auto_start").default(false),
  skippable: boolean("skippable").default(true),
  triggerPage: text("trigger_page"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
});

export const tutorialSteps = pgTable("tutorial_steps", {
  id: serial("id").primaryKey(),
  tutorialId: integer("tutorial_id").notNull().references(() => tutorials.id),
  title: text("title").notNull(),
  content: text("content").notNull(),
  stepType: text("step_type").default("text"), // text, quiz, completion
  stepReward: numeric("step_reward", { precision: 10, scale: 2 }).default("0"),
  order: integer("order").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const userTutorialProgress = pgTable("user_tutorial_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  tutorialId: integer("tutorial_id").notNull().references(() => tutorials.id),
  currentStepId: integer("current_step_id").references(() => tutorialSteps.id),
  completed: boolean("completed").default(false),
  skipped: boolean("skipped").default(false),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Add relations
export const tutorialRelations = relations(tutorials, ({ many, one }) => ({
  steps: many(tutorialSteps),
  createdByUser: one(users, {
    fields: [tutorials.createdBy],
    references: [users.id],
  }),
  updatedByUser: one(users, {
    fields: [tutorials.updatedBy],
    references: [users.id],
  }),
}));

export const tutorialStepRelations = relations(tutorialSteps, ({ one }) => ({
  tutorial: one(tutorials, {
    fields: [tutorialSteps.tutorialId],
    references: [tutorials.id],
  }),
}));

export const userTutorialProgressRelations = relations(userTutorialProgress, ({ one }) => ({
  user: one(users, {
    fields: [userTutorialProgress.userId],
    references: [users.id],
  }),
  tutorial: one(tutorials, {
    fields: [userTutorialProgress.tutorialId],
    references: [tutorials.id],
  }),
  currentStep: one(tutorialSteps, {
    fields: [userTutorialProgress.currentStepId],
    references: [tutorialSteps.id],
  }),
}));

// Export types
export type Tutorial = InferModel<typeof tutorials>;
export type TutorialStep = InferModel<typeof tutorialSteps>;
export type UserTutorialProgress = InferModel<typeof userTutorialProgress>;

// Export insert schemas
export const insertTutorialSchema = createInsertSchema(tutorials);
export const insertTutorialStepSchema = createInsertSchema(tutorialSteps);
export const insertUserTutorialProgressSchema = createInsertSchema(userTutorialProgress);