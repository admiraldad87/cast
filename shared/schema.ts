import { relations, InferModel } from "drizzle-orm";
import { pgTable, serial, text, timestamp, integer, boolean, numeric, json, decimal, unique, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Import lure system tables
export * from './lure-schema';

// Import redirects schema
export * from './schema-redirects';

// Import creeks from db schema
export { creeks } from '../db/schema';

// Users table definition
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  isAdmin: boolean("is_admin").default(false),
  avatarUrl: text("avatar_url"),
  emailVerified: boolean("email_verified").default(false),
  verificationToken: text("verification_token"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  role: text("role").default("user"),
  firstCollectionBonusReceived: boolean("first_collection_bonus_received").default(false),
  // SMS and notification fields
  phoneNumber: text("phone_number"),
  phoneVerified: boolean("phone_verified").default(false),
  // TikTok Authentication 
  tiktokId: text("tiktok_id"),
  tiktokUsername: text("tiktok_username"),
  tiktokAccessToken: text("tiktok_access_token"),
  tiktokRefreshToken: text("tiktok_refresh_token"),
  tiktokProfileUrl: text("tiktok_profile_url"),
  tiktokVerified: boolean("tiktok_verified").default(false),
  // Google Authentication
  googleId: text("google_id"),
  googleProfileUrl: text("google_profile_url"),
  // Facebook Authentication
  facebookId: text("facebook_id"),
  facebookProfileUrl: text("facebook_profile_url"),
  // Admin memos for user records
  memos: text("memos"),
  // User theme preference
  themeId: integer("theme_id").references(() => themes.id),
  // Leaderboard settings
  excludeFromLeaderboard: boolean("exclude_from_leaderboard").default(false),
});

// Weather alerts table for storing NWS alerts
export const weatherAlerts = pgTable("weather_alerts", {
  id: serial("id").primaryKey(),
  alertId: text("alert_id").notNull().unique(), // NWS alert ID to prevent duplicates
  event: text("event").notNull(), // Alert event type (e.g., "Flood Warning")
  headline: text("headline").notNull(), // Alert headline
  areaDesc: text("area_desc").notNull(), // Area description 
  severity: text("severity").notNull(), // Alert severity level
  urgency: text("urgency").notNull(), // Alert urgency level
  effective: timestamp("effective").notNull(), // When alert becomes effective
  expires: timestamp("expires").notNull(), // When alert expires
  description: text("description").notNull(), // Full alert description
  latitude: numeric("latitude", { precision: 10, scale: 6 }), // Alert location latitude
  longitude: numeric("longitude", { precision: 10, scale: 6 }), // Alert location longitude  
  stateCode: text("state_code").notNull(), // State code (OH, IN, KY, TN, PA)
  geometry: jsonb("geometry"), // GeoJSON geometry for alert area
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// StrikeTime horoscope table for daily fishing forecasts
export const strikeTimeHoroscopes = pgTable("strike_time_horoscopes", {
  id: serial("id").primaryKey(),
  creekId: integer("creek_id").references(() => creeks.id).notNull(),
  date: text("date").notNull(), // YYYY-MM-DD format
  horoscopeText: text("horoscope_text").notNull(), // Generated horoscope content
  fishingScore: integer("fishing_score").notNull(), // 1-10 fishing conditions score
  weatherConditions: text("weather_conditions").notNull(), // Weather summary
  solunarTimes: jsonb("solunar_times").notNull(), // Best feeding times
  lureRecommendations: jsonb("lure_recommendations").notNull(), // Top 5 lures with colors
  alertsIncluded: jsonb("alerts_included"), // Weather alerts that affected horoscope
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueCreekDate: unique().on(table.creekId, table.date), // One horoscope per creek per day
}));

// User location preferences for StrikeTime
export const userLocations = pgTable("user_locations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  name: text("name").notNull(), // User-friendly location name
  latitude: numeric("latitude", { precision: 10, scale: 6 }).notNull(),
  longitude: numeric("longitude", { precision: 10, scale: 6 }).notNull(),
  creekId: integer("creek_id").references(() => creeks.id), // Associated creek if available
  isDefault: boolean("is_default").default(false), // User's default location
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Permissions table definition
export const permissions = pgTable("permissions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  type: text("type").notNull(), // 'page', 'feature', 'resource', 'menu', 'individual'
  adminAccess: boolean("admin_access").default(true),
  creatorAccess: boolean("creator_access").default(false),
  userAccess: boolean("user_access").default(false),
  guestAccess: boolean("guest_access").default(false),
  bassCoinsEnabled: boolean("bass_coins_enabled").default(false),
  defaultReward: numeric("default_reward", { precision: 10, scale: 2 }),
  minReward: numeric("min_reward", { precision: 10, scale: 2 }),
  maxReward: numeric("max_reward", { precision: 10, scale: 2 }),
  cooldownMinutes: integer("cooldown_minutes").default(0),
  dailyLimit: integer("daily_limit").default(0),
  weeklyLimit: integer("weekly_limit").default(0),
  monthlyLimit: integer("monthly_limit").default(0),
});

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
  icon: text("icon"),
  tier: text("tier").notNull(),
  category: text("category").notNull(), // 'engagement' | 'content' | 'community' | 'streak'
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

export const bassCoinsFeatureRewardsRelations = relations(bassCoinsFeatureRewards, ({ one }) => ({
  feature: one(permissions, {
    fields: [bassCoinsFeatureRewards.featureId],
    references: [permissions.id],
  }),
}));

export const bassCoinsTransactionsRelations = relations(bassCoinsTransactions, ({ one }) => ({
  owner: one(users, {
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

export const bassCoinsLeaderboardRelations = relations(bassCoinsLeaderboard, ({ one }) => ({
  owner: one(users, {
    fields: [bassCoinsLeaderboard.userId],
    references: [users.id],
  }),
}));

export const bassCoinsAchievementsRelations = relations(bassCoinsAchievements, ({ many }) => ({
  userAchievements: many(userAchievements),
}));

export const userAchievementsRelations = relations(userAchievements, ({ one }) => ({
  owner: one(users, {
    fields: [userAchievements.userId],
    references: [users.id],
  }),
  achievement: one(bassCoinsAchievements, {
    fields: [userAchievements.achievementId],
    references: [bassCoinsAchievements.id],
  }),
}));

export const bassCoinsFeatureStatsRelations = relations(bassCoinsFeatureStats, ({ one }) => ({
  feature: one(permissions, {
    fields: [bassCoinsFeatureStats.featureId],
    references: [permissions.id],
  }),
}));

// Comments table definition
export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  userId: integer("user_id").notNull().references(() => users.id),
  castId: integer("cast_id").notNull().references(() => casts.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User cast likes table to track who liked which casts
export const userCastLikes = pgTable("user_cast_likes", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  castId: integer("cast_id")
    .notNull()
    .references(() => casts.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    userCastUnique: unique().on(table.userId, table.castId),
  };
});

// Add relations for user cast likes
export const userCastLikesRelations = relations(userCastLikes, ({ one }) => ({
  user: one(users, {
    fields: [userCastLikes.userId],
    references: [users.id],
  }),
  cast: one(casts, {
    fields: [userCastLikes.castId],
    references: [casts.id],
  }),
}));

export type BassCoinsSettings = InferModel<typeof bassCoinsSettings>;
export type BassCoinsFeatureReward = InferModel<typeof bassCoinsFeatureRewards>;
export type BassCoinsTransaction = InferModel<typeof bassCoinsTransactions>;
export type BassCoinsLeaderboard = InferModel<typeof bassCoinsLeaderboard>;
export type BassCoinsAchievement = InferModel<typeof bassCoinsAchievements>;
export type UserAchievement = InferModel<typeof userAchievements>;
export type BassCoinsFeatureStats = InferModel<typeof bassCoinsFeatureStats>;
export type UserCastLike = InferModel<typeof userCastLikes>;

// Creator verification system
export const creatorVerificationRequests = pgTable("creator_verification_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  creatorId: integer("creator_id").notNull().references(() => creators.id, { onDelete: "cascade" }),
  verificationCode: text("verification_code").notNull(),
  status: text("status", { enum: ["pending", "approved", "rejected", "expired", "failed"] }).default("pending").notNull(),
  socialMediaLinks: json("social_media_links").default({}).notNull(),
  adminNotes: text("admin_notes"),
  verifiedAt: timestamp("verified_at"),
  rejectedAt: timestamp("rejected_at"),
  expiredAt: timestamp("expired_at"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  geoLocation: json("geo_location").default({}),
  attemptCount: integer("attempt_count").default(0),
  lastAttemptAt: timestamp("last_attempt_at"),
  verificationData: json("verification_data").default({}),
  deleted: boolean("deleted").default(false),
  failureReason: text("failure_reason"),
  // Admin approval tracking
  adminApprovedBy: integer("admin_approved_by").references(() => users.id),
  adminApprovedAt: timestamp("admin_approved_at"),
  adminRejectedBy: integer("admin_rejected_by").references(() => users.id),
  adminRejectedAt: timestamp("admin_rejected_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const creatorVerificationRequestsRelations = relations(creatorVerificationRequests, ({ one }) => ({
  owner: one(users, { fields: [creatorVerificationRequests.userId], references: [users.id] }),
  creator: one(creators, { fields: [creatorVerificationRequests.creatorId], references: [creators.id] }),
}));

export type CreatorVerificationRequest = InferModel<typeof creatorVerificationRequests>;
export const insertCreatorVerificationRequestSchema = createInsertSchema(creatorVerificationRequests);
export const selectCreatorVerificationRequestSchema = createSelectSchema(creatorVerificationRequests);

export const insertBassCoinsFeatureRewardSchema = createInsertSchema(bassCoinsFeatureRewards);
export const insertBassCoinsTransactionSchema = createInsertSchema(bassCoinsTransactions);
export const insertBassCoinsAchievementSchema = createInsertSchema(bassCoinsAchievements);
export const insertUserAchievementSchema = createInsertSchema(userAchievements);
export const insertBassCoinsLeaderboardSchema = createInsertSchema(bassCoinsLeaderboard);
export const insertBassCoinsFeatureStatsSchema = createInsertSchema(bassCoinsFeatureStats);
export const insertUserCastLikeSchema = createInsertSchema(userCastLikes);

export const selectBassCoinsAchievementSchema = createSelectSchema(bassCoinsAchievements);
export const selectUserAchievementSchema = createSelectSchema(userAchievements);
export const selectBassCoinsLeaderboardSchema = createSelectSchema(bassCoinsLeaderboard);
export const selectBassCoinsFeatureStatsSchema = createSelectSchema(bassCoinsFeatureStats);
export const selectUserCastLikeSchema = createSelectSchema(userCastLikes);

// CMS block editor pages
export const cmsPages = pgTable("cms_pages", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  content: text("content"),
  isActive: boolean("is_active").notNull().default(true),
  hasCustomCode: boolean("has_custom_code").notNull().default(false),
  customCodePath: text("custom_code_path"),
  pageBlocks: jsonb("page_blocks"), // Stores the full block data structure
  template: text("template").default("default"),
  status: text("status", { enum: ["draft", "published", "archived"] }).default("draft").notNull(),
  publishedAt: timestamp("published_at"),
  expiresAt: timestamp("expires_at"),
  viewCount: integer("view_count").default(0),
  lastViewedAt: timestamp("last_viewed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").notNull().references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
});

export const cmsPageMetadata = pgTable("cms_page_metadata", {
  id: serial("id").primaryKey(),
  pageId: integer("page_id").notNull().references(() => cmsPages.id, { onDelete: "cascade" }),
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  metaKeywords: text("meta_keywords"),
  ogTitle: text("og_title"),
  ogDescription: text("og_description"),
  ogImage: text("og_image"),
  twitterTitle: text("twitter_title"),
  twitterDescription: text("twitter_description"),
  twitterImage: text("twitter_image"),
  canonicalUrl: text("canonical_url"),
  structuredData: jsonb("structured_data"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const cmsPagePermissions = pgTable("cms_page_permissions", {
  id: serial("id").primaryKey(),
  pageId: integer("page_id").notNull().references(() => cmsPages.id, { onDelete: "cascade" }),
  adminAccess: boolean("admin_access").default(true).notNull(),
  creatorAccess: boolean("creator_access").default(false).notNull(),
  userAccess: boolean("user_access").default(false).notNull(),
  guestAccess: boolean("guest_access").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const cmsPageRevisions = pgTable("cms_page_revisions", {
  id: serial("id").primaryKey(),
  pageId: integer("page_id").notNull().references(() => cmsPages.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content"),
  pageBlocks: jsonb("page_blocks"),
  revisionNumber: integer("revision_number").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: integer("created_by").notNull().references(() => users.id),
  restoredAt: timestamp("restored_at"),
  restoredBy: integer("restored_by").references(() => users.id),
  comment: text("comment"),
});

// Relations
export const cmsPagesRelations = relations(cmsPages, ({ one, many }) => ({
  permissions: one(cmsPagePermissions, {
    fields: [cmsPages.id],
    references: [cmsPagePermissions.pageId],
  }),
  metadata: one(cmsPageMetadata, {
    fields: [cmsPages.id],
    references: [cmsPageMetadata.pageId],
  }),
  revisions: many(cmsPageRevisions),
  creator: one(users, {
    fields: [cmsPages.createdBy],
    references: [users.id],
  }),
  updater: one(users, {
    fields: [cmsPages.updatedBy],
    references: [users.id],
  }),
}));

export const cmsPageMetadataRelations = relations(cmsPageMetadata, ({ one }) => ({
  page: one(cmsPages, {
    fields: [cmsPageMetadata.pageId],
    references: [cmsPages.id],
  }),
}));

export const cmsPagePermissionsRelations = relations(cmsPagePermissions, ({ one }) => ({
  page: one(cmsPages, {
    fields: [cmsPagePermissions.pageId],
    references: [cmsPages.id],
  }),
}));

export const cmsPageRevisionsRelations = relations(cmsPageRevisions, ({ one }) => ({
  page: one(cmsPages, {
    fields: [cmsPageRevisions.pageId],
    references: [cmsPages.id],
  }),
  creator: one(users, {
    fields: [cmsPageRevisions.createdBy],
    references: [users.id],
  }),
  restorer: one(users, {
    fields: [cmsPageRevisions.restoredBy],
    references: [users.id],
  }),
}));

// Types for CMS
export type CmsPage = typeof cmsPages.$inferSelect;
export type CmsPageInsert = typeof cmsPages.$inferInsert;
export type CmsPageMetadata = typeof cmsPageMetadata.$inferSelect;
export type CmsPageMetadataInsert = typeof cmsPageMetadata.$inferInsert;
export type CmsPagePermissions = typeof cmsPagePermissions.$inferSelect;
export type CmsPagePermissionsInsert = typeof cmsPagePermissions.$inferInsert;
export type CmsPageRevision = typeof cmsPageRevisions.$inferSelect;
export type CmsPageRevisionInsert = typeof cmsPageRevisions.$inferInsert;

// Insert schemas for CMS
export const insertCmsPageSchema = createInsertSchema(cmsPages, {
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, {
    message: "Slug can only contain lowercase letters, numbers, and hyphens"
  }),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  publishedAt: z.date().optional(),
  expiresAt: z.date().optional(),
});

export const insertCmsPageMetadataSchema = createInsertSchema(cmsPageMetadata, {
  pageId: z.number().int().positive(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  metaKeywords: z.string().optional(),
  ogTitle: z.string().optional(),
  ogDescription: z.string().optional(),
  ogImage: z.string().optional(),
  twitterTitle: z.string().optional(),
  twitterDescription: z.string().optional(),
  twitterImage: z.string().optional(),
  canonicalUrl: z.string().optional(),
  structuredData: z.any().optional(),
});

export const insertCmsPagePermissionsSchema = createInsertSchema(cmsPagePermissions, {
  pageId: z.number().int().positive(),
  adminAccess: z.boolean().default(true),
  creatorAccess: z.boolean().default(false),
  userAccess: z.boolean().default(false),
  guestAccess: z.boolean().default(false),
});

export const insertCmsPageRevisionSchema = createInsertSchema(cmsPageRevisions, {
  pageId: z.number().int().positive(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  revisionNumber: z.number().int().positive(),
  comment: z.string().optional(),
});

// Select schemas for CMS
export const selectCmsPageSchema = createSelectSchema(cmsPages);
export const selectCmsPageMetadataSchema = createSelectSchema(cmsPageMetadata);
export const selectCmsPagePermissionsSchema = createSelectSchema(cmsPagePermissions);
export const selectCmsPageRevisionSchema = createSelectSchema(cmsPageRevisions);

export const tutorials = pgTable("tutorials", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  icon: text("icon"),
  totalReward: numeric("totalReward", { precision: 10, scale: 2 }).default("0"),
  requiredRole: text("requiredRole").default("user"),
  status: text("status").default("draft"),
  isOnboarding: boolean("isOnboarding").default(false),
  autoStart: boolean("autoStart").default(false),
  skippable: boolean("skippable").default(true),
  triggerPage: text("triggerPage"),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
  createdBy: integer("createdBy").references(() => users.id),
  updatedBy: integer("updatedBy").references(() => users.id),
});

export const tutorialSteps = pgTable("tutorial_steps", {
  id: serial("id").primaryKey(),
  tutorialId: integer("tutorialId").notNull().references(() => tutorials.id),
  title: text("title").notNull(),
  content: text("content").notNull(),
  stepType: text("stepType").default("text"),
  stepReward: numeric("stepReward", { precision: 10, scale: 2 }).default("0"),
  order: integer("order").notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow(),
});

export const userTutorialProgress = pgTable("user_tutorial_progress", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id),
  tutorialId: integer("tutorialId").notNull().references(() => tutorials.id),
  currentStepId: integer("currentStepId").references(() => tutorialSteps.id),
  completed: boolean("completed").default(false),
  skipped: boolean("skipped").default(false),
  startedAt: timestamp("startedAt").defaultNow(),
  completedAt: timestamp("completedAt"),
});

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
  owner: one(users, {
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

export const testingReports = pgTable("testing_reports", {
  id: serial("id").primaryKey(),
  reportId: text("report_id").unique().notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
  testType: text("test_type").notNull(),
  instructions: text("instructions"),
  bugsFound: integer("bugs_found").default(0),
  totalTests: integer("total_tests").default(0),
  successRate: decimal("success_rate", { precision: 5, scale: 2 }),
  reportData: jsonb("report_data").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const testingReportsRelations = relations(testingReports, ({}) => ({}));

export type Tutorial = InferModel<typeof tutorials>;
export type TutorialStep = InferModel<typeof tutorialSteps>;
export type UserTutorialProgress = InferModel<typeof userTutorialProgress>;
export type User = InferModel<typeof users>;



export const insertTutorialSchema = createInsertSchema(tutorials);
export const insertTutorialStepSchema = createInsertSchema(tutorialSteps);
export const insertUserTutorialProgressSchema = createInsertSchema(userTutorialProgress);
// Import from db/schema to prevent circular dependencies
import { creators, casts, creeks } from '@db/schema';



// Creator scoring history table
// Creator levels table definition
export const creatorLevels = pgTable("creator_levels", {
  id: serial("id").primaryKey(),
  level_number: integer("level_number").notNull().unique(),
  name: text("name").notNull(),
  required_casts: integer("required_casts").notNull(),
  required_likes: integer("required_likes").notNull(),
  required_followers: integer("required_followers").notNull(),
  required_quality_score: integer("required_quality_score"),
  perks: json("perks").notNull(),
  badge_url: text("badge_url"),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
  active: boolean("active").default(true),
});

export const creatorScoringHistory = pgTable("creator_scoring_history", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id").references(() => creators.id),
  internalRating: numeric("internal_rating", { precision: 5, scale: 2 }),
  contentQualityScore: numeric("content_quality_score", { precision: 5, scale: 2 }),
  engagementRate: numeric("engagement_rate", { precision: 5, scale: 2 }),
  totalLikes: integer("total_likes"),
  totalViews: integer("total_views"),
  totalClickThroughs: integer("total_click_throughs").default(0),
  clickThroughRate: numeric("click_through_rate", { precision: 5, scale: 2 }).default("0"),
  calculatedAt: timestamp("calculated_at").defaultNow(),
});

export const creatorScoringHistoryRelations = relations(creatorScoringHistory, ({ one }) => ({
  creator: one(creators, {
    fields: [creatorScoringHistory.creatorId],
    references: [creators.id],
  }),
}));

export type CreatorScoringHistory = InferModel<typeof creatorScoringHistory>;
export const insertCreatorScoringHistorySchema = createInsertSchema(creatorScoringHistory);
export const selectCreatorScoringHistorySchema = createSelectSchema(creatorScoringHistory);

// Creator Levels 
export type CreatorLevel = typeof creatorLevels.$inferSelect;
export type InsertCreatorLevel = typeof creatorLevels.$inferInsert;
export const insertCreatorLevelSchema = createInsertSchema(creatorLevels);
export const selectCreatorLevelSchema = createSelectSchema(creatorLevels);

// Creator Levels Relations
export const creatorLevelsRelations = relations(creatorLevels, ({ many }) => ({
  creators: many(creators),
}));

// Theme management
export type ThemeType = 'light' | 'dark' | 'ocean' | 'forest' | 'sunset' | 'midnight' | 'purple' | 'mint' | 'coffee' | 'coral' | 'original' | string;

export const themes = pgTable("themes", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  isDefault: boolean("is_default").default(false),
  isActive: boolean("is_active").default(true),
  colorScheme: text("color_scheme").default("light"), // light or dark
  colors: json("colors").notNull(), // JSON object with color values
  headerColors: json("header_colors"), // JSON object with header-specific colors
  sidebarColors: json("sidebar_colors"), // JSON object with sidebar-specific colors
  navMenuColors: json("nav_menu_colors"), // Navigation menu colors
  creekContainerColors: json("creek_container_colors"), // Favorited/popular creeks container
  iconColors: json("icon_colors"), // Various icon colors (sidebar, navigation, logout)
  buttonColors: json("button_colors"), // Button styling (signup/login, view cast)
  cardColors: json("card_colors"), // Card styling and icons
  avatarColors: json("avatar_colors"), // Default avatar colors
  backgroundElementColors: json("background_element_colors"), // Floating dynamic background icons
  cssDesktop: text("css_desktop"), // Desktop-specific CSS
  cssTablet: text("css_tablet"),   // Tablet-specific CSS
  cssMobile: text("css_mobile"),   // Mobile-specific CSS
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
});

export const themeRelations = relations(themes, ({ one }) => ({
  createdByUser: one(users, {
    fields: [themes.createdBy],
    references: [users.id],
  }),
  updatedByUser: one(users, {
    fields: [themes.updatedBy],
    references: [users.id],
  }),
}));

export type Theme = typeof themes.$inferSelect;
export type InsertTheme = typeof themes.$inferInsert;
export const insertThemeSchema = createInsertSchema(themes);
export const selectThemeSchema = createSelectSchema(themes);

// FAQs table definition
export const faqs = pgTable("faqs", {
  id: serial("id").primaryKey(),
  category: text("category").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  order: integer("order").default(0),
  icon: text("icon"),
  isPublished: boolean("is_published").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type FAQ = typeof faqs.$inferSelect;
export type InsertFAQ = typeof faqs.$inferInsert;
export const insertFaqSchema = createInsertSchema(faqs);
export const selectFaqSchema = createSelectSchema(faqs);

// Comment votes tracking who voted what
export const commentVotes = pgTable("comment_votes", {
  id: serial("id").primaryKey(),
  commentId: integer("comment_id")
    .notNull()
    .references(() => comments.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  voteType: text("vote_type", { enum: ["upvote", "downvote"] }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    // Ensure a user can only vote once per comment
    userCommentUnique: unique().on(table.userId, table.commentId),
  };
});

// User follows for social networking
export const userFollows = pgTable("user_follows", {
  id: serial("id").primaryKey(),
  followerId: integer("follower_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  followeeId: integer("followee_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    // Ensure a user can only follow another user once
    followerFolloweeUnique: unique().on(table.followerId, table.followeeId),
  };
});

// Collection follows
export const collectionFollows = pgTable("collection_follows", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  collectionId: integer("collection_id")
    .notNull()
    .references(() => collections.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    // Ensure a user can only follow a collection once
    userCollectionUnique: unique().on(table.userId, table.collectionId),
  };
});

// Awards that can be given to comments or casts
export const awardTypes = pgTable("award_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  iconUrl: text("icon_url"),
  bassCoinsPrice: integer("bass_coins_price").notNull(),
  tier: text("tier", { enum: ["bronze", "silver", "gold", "platinum"] }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  isActive: boolean("is_active").default(true).notNull(),
});

// Awarded items (casts or comments)
export const awards = pgTable("awards", {
  id: serial("id").primaryKey(),
  awardTypeId: integer("award_type_id")
    .notNull()
    .references(() => awardTypes.id),
  grantedByUserId: integer("granted_by_user_id")
    .notNull()
    .references(() => users.id),
  receivingUserId: integer("receiving_user_id")
    .notNull()
    .references(() => users.id),
  resourceType: text("resource_type", { enum: ["cast", "comment"] }).notNull(),
  resourceId: integer("resource_id").notNull(), // Either cast ID or comment ID
  message: text("message"), // Optional message from granter
  createdAt: timestamp("created_at").defaultNow(),
});

export const commentsRelations = relations(comments, ({ one, many }) => ({
  owner: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  cast: one(casts, {
    fields: [comments.castId],
    references: [casts.id],
  }),
  votes: many(commentVotes),
}));

export const commentVotesRelations = relations(commentVotes, ({ one }) => ({
  comment: one(comments, {
    fields: [commentVotes.commentId],
    references: [comments.id],
  }),
  owner: one(users, {
    fields: [commentVotes.userId],
    references: [users.id],
  }),
}));

export const awardTypesRelations = relations(awardTypes, ({ many }) => ({
  awards: many(awards),
}));

export const awardsRelations = relations(awards, ({ one }) => ({
  awardType: one(awardTypes, {
    fields: [awards.awardTypeId],
    references: [awardTypes.id],
  }),
  grantedByUser: one(users, {
    fields: [awards.grantedByUserId],
    references: [users.id],
  }),
  receivingUser: one(users, {
    fields: [awards.receivingUserId], 
    references: [users.id],
  }),
}));

export type Comment = typeof comments.$inferSelect;
export type CommentVote = typeof commentVotes.$inferSelect;
export type AwardType = typeof awardTypes.$inferSelect;
export type Award = typeof awards.$inferSelect;

// TourneyX Tournament Management System - Admin Only
// Tournament tables
export const tournaments = pgTable("tournaments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  registrationStartDate: timestamp("registration_start_date").notNull(),
  registrationEndDate: timestamp("registration_end_date").notNull(),
  location: text("location"),
  maxParticipants: integer("max_participants").default(100),
  entryFee: integer("entry_fee").default(0),
  prizePool: integer("prize_pool").default(0),
  rules: text("rules"),
  status: text("status").default("draft").notNull(), // draft, open, in-progress, completed, cancelled
  creekId: integer("creek_id").references(() => creeks.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").notNull().references(() => users.id),
  isPrivate: boolean("is_private").default(false),
  tournamentType: text("tournament_type").default("standard").notNull(), // standard, team, special
  logoUrl: text("logo_url"),
  bannerUrl: text("banner_url"),
  isAdminOnly: boolean("is_admin_only").default(true).notNull(), // Set to true by default for admin-only access
  // Payment processing options - multiple options allowed
  paymentMethods: json("payment_methods").default('[]'), // Array of payment method objects
  // Communication methods - multiple options allowed
  communicationMethods: json("communication_methods").default('[]'), // Array of communication method objects
  stripeProductId: text("stripe_product_id"), // For Stripe integration
  paypalButtonId: text("paypal_button_id"), // For PayPal integration
  requiresPayment: boolean("requires_payment").default(false),
  paymentInstructions: text("payment_instructions"), // Custom payment instructions
});

// Tournament Participants
export const tournamentParticipants = pgTable("tournament_participants", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id),
  registrationDate: timestamp("registration_date").defaultNow(),
  status: text("status").default("registered").notNull(), // registered, checked-in, disqualified, withdrawn
  paymentStatus: text("payment_status").default("pending").notNull(), // pending, completed, refunded
  boatNumber: integer("boat_number"),
  teamName: text("team_name"),
  notes: text("notes"),
  checkedInAt: timestamp("checked_in_at"),
});

// Tournament Catches/Submissions
export const tournamentCatches = pgTable("tournament_catches", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  participantId: integer("participant_id").notNull().references(() => tournamentParticipants.id, { onDelete: "cascade" }),
  length: decimal("length", { precision: 5, scale: 2 }).notNull(),
  weight: decimal("weight", { precision: 5, scale: 2 }),
  species: text("species").notNull(),
  photoUrl: text("photo_url").notNull(),
  submissionTime: timestamp("submission_time").defaultNow(),
  approvalStatus: text("approval_status").default("pending").notNull(), // pending, approved, rejected
  approvedBy: integer("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  notes: text("notes"),
  location: text("location"),
  metadata: json("metadata").default({}),
});

// Tournament Leaderboard
export const tournamentLeaderboard = pgTable("tournament_leaderboard", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  participantId: integer("participant_id").notNull().references(() => tournamentParticipants.id, { onDelete: "cascade" }),
  totalCatches: integer("total_catches").default(0),
  totalWeight: decimal("total_weight", { precision: 10, scale: 2 }).default("0"),
  largestCatch: decimal("largest_catch", { precision: 5, scale: 2 }).default("0"),
  rank: integer("rank"),
  lastUpdated: timestamp("last_updated").defaultNow(),
});

// Tournament Updates/Announcements
export const tournamentAnnouncements = pgTable("tournament_announcements", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: integer("created_by").notNull().references(() => users.id),
  isPinned: boolean("is_pinned").default(false),
  isEmergency: boolean("is_emergency").default(false),
});

// Tournament Rules
export const tournamentRules = pgTable("tournament_rules", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  ruleNumber: integer("rule_number").notNull(),
  ruleText: text("rule_text").notNull(),
  category: text("category").default("general"), // general, scoring, equipment, safety
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tournament Prizes
export const tournamentPrizes = pgTable("tournament_prizes", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id, { onDelete: "cascade" }),
  rank: integer("rank").notNull(),
  prizeDescription: text("prize_description").notNull(),
  cashValue: decimal("cash_value", { precision: 10, scale: 2 }),
  sponsorId: integer("sponsor_id"),
  prizeType: text("prize_type").default("cash"), // cash, product, trophy, other
});

// Define relationships
export const tournamentsRelations = relations(tournaments, ({ many, one }) => ({
  participants: many(tournamentParticipants),
  catches: many(tournamentCatches),
  leaderboard: many(tournamentLeaderboard),
  announcements: many(tournamentAnnouncements),
  rules: many(tournamentRules),
  prizes: many(tournamentPrizes),
  creek: one(creeks, {
    fields: [tournaments.creekId],
    references: [creeks.id],
  }),
  creator: one(users, {
    fields: [tournaments.createdBy],
    references: [users.id],
  }),
}));

export const tournamentParticipantsRelations = relations(tournamentParticipants, ({ one, many }) => ({
  tournament: one(tournaments, {
    fields: [tournamentParticipants.tournamentId],
    references: [tournaments.id],
  }),
  user: one(users, {
    fields: [tournamentParticipants.userId],
    references: [users.id],
  }),
  catches: many(tournamentCatches),
  leaderboardEntry: many(tournamentLeaderboard),
}));

export const tournamentCatchesRelations = relations(tournamentCatches, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [tournamentCatches.tournamentId],
    references: [tournaments.id],
  }),
  participant: one(tournamentParticipants, {
    fields: [tournamentCatches.participantId],
    references: [tournamentParticipants.id],
  }),
  approver: one(users, {
    fields: [tournamentCatches.approvedBy],
    references: [users.id],
  }),
}));

export const tournamentLeaderboardRelations = relations(tournamentLeaderboard, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [tournamentLeaderboard.tournamentId],
    references: [tournaments.id],
  }),
  participant: one(tournamentParticipants, {
    fields: [tournamentLeaderboard.participantId],
    references: [tournamentParticipants.id],
  }),
}));

export const tournamentAnnouncementsRelations = relations(tournamentAnnouncements, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [tournamentAnnouncements.tournamentId],
    references: [tournaments.id],
  }),
  creator: one(users, {
    fields: [tournamentAnnouncements.createdBy],
    references: [users.id],
  }),
}));

export const tournamentRulesRelations = relations(tournamentRules, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [tournamentRules.tournamentId],
    references: [tournaments.id],
  }),
}));

export const tournamentPrizesRelations = relations(tournamentPrizes, ({ one }) => ({
  tournament: one(tournaments, {
    fields: [tournamentPrizes.tournamentId],
    references: [tournaments.id],
  }),
}));

// Export type definitions
export type Tournament = typeof tournaments.$inferSelect;
export type TournamentParticipant = typeof tournamentParticipants.$inferSelect;
export type TournamentCatch = typeof tournamentCatches.$inferSelect;
export type TournamentLeaderboard = typeof tournamentLeaderboard.$inferSelect;
export type TournamentAnnouncement = typeof tournamentAnnouncements.$inferSelect;
export type TournamentRule = typeof tournamentRules.$inferSelect;
export type TournamentPrize = typeof tournamentPrizes.$inferSelect;

// Export insert schemas
export const insertTournamentSchema = createInsertSchema(tournaments);
export const insertTournamentParticipantSchema = createInsertSchema(tournamentParticipants);
export const insertTournamentCatchSchema = createInsertSchema(tournamentCatches);
export const insertTournamentLeaderboardSchema = createInsertSchema(tournamentLeaderboard);
export const insertTournamentAnnouncementSchema = createInsertSchema(tournamentAnnouncements);
export const insertTournamentRuleSchema = createInsertSchema(tournamentRules);
export const insertTournamentPrizeSchema = createInsertSchema(tournamentPrizes);

// Tournament discussions table
export const tournamentDiscussions = pgTable("tournament_discussions", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id),
  userId: integer("user_id").notNull().references(() => users.id),
  message: text("message").notNull(),
  isPublic: boolean("is_public").default(true),
  isPinned: boolean("is_pinned").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tournament payments table
export const tournamentPayments = pgTable("tournament_payments", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id),
  userId: integer("user_id").notNull().references(() => users.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  platformFee: decimal("platform_fee", { precision: 10, scale: 2 }).default("0.00"),
  paymentMethod: text("payment_method").notNull(), // 'paypal', 'credit_card', 'bass_coins'
  paymentStatus: text("payment_status").default("pending"), // 'pending', 'completed', 'failed', 'refunded'
  transactionId: text("transaction_id"),
  paypalLink: text("paypal_link"), // Creator's PayPal.me link
  creatorPhoneNumber: text("creator_phone_number"), // For SMS submissions
  creatorFacebookName: text("creator_facebook_name"), // For Messenger submissions
  createdAt: timestamp("created_at").defaultNow(),
});

// Tournament catch submissions table (enhanced)
export const tournamentCatchSubmissions = pgTable("tournament_catch_submissions", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull().references(() => tournaments.id),
  userId: integer("user_id").notNull().references(() => users.id),
  photoUrl: text("photo_url").notNull(),
  species: text("species"),
  lengthInches: decimal("length_inches", { precision: 4, scale: 2 }),
  weightPounds: decimal("weight_pounds", { precision: 5, scale: 2 }),
  aiVerified: boolean("ai_verified").default(false),
  aiConfidence: decimal("ai_confidence", { precision: 3, scale: 2 }),
  speciesConfidence: decimal("species_confidence", { precision: 3, scale: 2 }),
  lengthConfidence: decimal("length_confidence", { precision: 3, scale: 2 }),
  mouthClosedConfidence: decimal("mouth_closed_confidence", { precision: 3, scale: 2 }),
  verificationNotes: text("verification_notes"),
  submissionMethod: text("submission_method"), // 'website', 'messenger', 'sms'
  gpsLatitude: decimal("gps_latitude", { precision: 10, scale: 8 }),
  gpsLongitude: decimal("gps_longitude", { precision: 11, scale: 8 }),
  status: text("status").default("pending"), // 'pending', 'approved', 'rejected'
  reviewedBy: integer("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Export insert types
export type InsertTournament = z.infer<typeof insertTournamentSchema>;
export type InsertTournamentParticipant = z.infer<typeof insertTournamentParticipantSchema>;
export type InsertTournamentCatch = z.infer<typeof insertTournamentCatchSchema>;
export type InsertTournamentLeaderboard = z.infer<typeof insertTournamentLeaderboardSchema>;
export type InsertTournamentAnnouncement = z.infer<typeof insertTournamentAnnouncementSchema>;
export type InsertTournamentRule = z.infer<typeof insertTournamentRuleSchema>;
export type InsertTournamentPrize = z.infer<typeof insertTournamentPrizeSchema>;

// New table schemas and types
export const insertTournamentDiscussionSchema = createInsertSchema(tournamentDiscussions);
export const insertTournamentPaymentSchema = createInsertSchema(tournamentPayments);
export const insertTournamentCatchSubmissionSchema = createInsertSchema(tournamentCatchSubmissions);

export type TournamentDiscussion = typeof tournamentDiscussions.$inferSelect;
export type TournamentPayment = typeof tournamentPayments.$inferSelect;
export type TournamentCatchSubmission = typeof tournamentCatchSubmissions.$inferSelect;

export type InsertTournamentDiscussion = z.infer<typeof insertTournamentDiscussionSchema>;
export type InsertTournamentPayment = z.infer<typeof insertTournamentPaymentSchema>;
export type InsertTournamentCatchSubmission = z.infer<typeof insertTournamentCatchSubmissionSchema>;

export const insertCommentSchema = createInsertSchema(comments);
export const selectCommentSchema = createSelectSchema(comments);
export const insertCommentVoteSchema = createInsertSchema(commentVotes);
export const selectCommentVoteSchema = createSelectSchema(commentVotes);
export const insertAwardTypeSchema = createInsertSchema(awardTypes);
export const selectAwardTypeSchema = createSelectSchema(awardTypes);
export const insertAwardSchema = createInsertSchema(awards);
export const selectAwardSchema = createSelectSchema(awards);

// Lure database tables
// Lure Brand Table
export const lureBrands = pgTable("lure_brands", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  website: text("website"),
  logoUrl: text("logo_url"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
  order: integer("order").default(0),
});

export const lureCategories = pgTable("lure_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  icon: text("icon"),
  order: integer("order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
});

export const lures = pgTable("lures", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  categoryId: integer("category_id").references(() => lureCategories.id),
  brandId: integer("brand_id").references(() => lureBrands.id),
  manufacturer: text("manufacturer"),
  imageUrl: text("image_url"),
  additionalImages: text("additional_images").array(),
  price: numeric("price", { precision: 10, scale: 2 }),
  size: text("size"),
  weight: text("weight"),
  length: text("length"),
  color: text("color"),
  colorDescription: text("color_description"),
  pattern: text("pattern"),
  hookSize: text("hook_size"),
  material: text("material"),
  buyUrl: text("buy_url"),
  articleUrl: text("article_url"),
  availabilityStatus: text("availability_status").default("available"),
  featured: boolean("featured").default(false),
  isActive: boolean("is_active").default(true),
  featuredImageId: integer("featured_image_id"),
  averageRating: numeric("average_rating", { precision: 3, scale: 2 }),
  reviewCount: integer("review_count").default(0),
  viewCount: integer("view_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
  approvedBy: integer("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
});

export const lureReviews = pgTable("lure_reviews", {
  id: serial("id").primaryKey(),
  lureId: integer("lure_id").references(() => lures.id, { onDelete: "cascade" }).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  rating: integer("rating").notNull(), // 1-5 stars
  title: text("title"),
  content: text("content"),
  pros: text("pros"),
  cons: text("cons"),
  fishCaught: integer("fish_caught").default(0),
  creekId: integer("creek_id").references(() => creeks.id),
  imageUrls: text("image_urls").array(),
  helpfulVotes: integer("helpful_votes").default(0),
  reportCount: integer("report_count").default(0),
  verified: boolean("verified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const lureImages = pgTable("lure_images", {
  id: serial("id").primaryKey(),
  lureId: integer("lure_id").references(() => lures.id, { onDelete: "cascade" }).notNull(),
  imageUrl: text("image_url").notNull(),
  isPrimary: boolean("is_primary").default(false),
  order: integer("order").default(0),
  title: text("title"),
  description: text("description"),
  uploadedBy: integer("uploaded_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const lureTips = pgTable("lure_tips", {
  id: serial("id").primaryKey(),
  lureId: integer("lure_id").references(() => lures.id, { onDelete: "cascade" }).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tip: text("tip").notNull(),
  isApproved: boolean("is_approved").default(false),
  approvedBy: integer("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  upvotes: integer("upvotes").default(0),
  reportCount: integer("report_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const userFavoriteLures = pgTable("user_favorite_lures", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  lureId: integer("lure_id").references(() => lures.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => ({
  unq: unique().on(t.userId, t.lureId),
}));

export const lureFavorites = pgTable("lure_favorites", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  lureId: integer("lure_id").references(() => lures.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (t) => ({
  unq: unique().on(t.userId, t.lureId),
}));

// Relationships
export const lureBrandsRelations = relations(lureBrands, ({ many, one }) => ({
  lures: many(lures),
  createdByUser: one(users, {
    fields: [lureBrands.createdBy],
    references: [users.id],
  }),
}));

export const lureCategoriesRelations = relations(lureCategories, ({ many, one }) => ({
  lures: many(lures),
  createdByUser: one(users, {
    fields: [lureCategories.createdBy],
    references: [users.id],
  }),
}));

export const luresRelations = relations(lures, ({ many, one }) => ({
  category: one(lureCategories, {
    fields: [lures.categoryId],
    references: [lureCategories.id],
  }),
  brand: one(lureBrands, {
    fields: [lures.brandId],
    references: [lureBrands.id],
  }),
  reviews: many(lureReviews),
  favorites: many(lureFavorites),
  images: many(lureImages),
  tips: many(lureTips),
  prices: many(lurePrices), // Add relationship to lure prices
  priceAlerts: many(userPriceAlerts), // Add relationship to user price alerts
  priceHistory: many(lurePriceHistory), // Add relationship to price history
  createdByUser: one(users, {
    fields: [lures.createdBy],
    references: [users.id],
  }),
  approvedByUser: one(users, {
    fields: [lures.approvedBy],
    references: [users.id],
  }),
}));

export const lureReviewsRelations = relations(lureReviews, ({ one }) => ({
  lure: one(lures, {
    fields: [lureReviews.lureId],
    references: [lures.id],
  }),
  user: one(users, {
    fields: [lureReviews.userId],
    references: [users.id],
  }),
  creek: one(creeks, {
    fields: [lureReviews.creekId],
    references: [creeks.id],
  }),
}));

export const lureFavoritesRelations = relations(lureFavorites, ({ one }) => ({
  lure: one(lures, {
    fields: [lureFavorites.lureId],
    references: [lures.id],
  }),
  user: one(users, {
    fields: [lureFavorites.userId],
    references: [users.id],
  }),
}));

export const lureImagesRelations = relations(lureImages, ({ one }) => ({
  lure: one(lures, {
    fields: [lureImages.lureId],
    references: [lures.id],
  }),
  uploadedByUser: one(users, {
    fields: [lureImages.uploadedBy],
    references: [users.id],
  }),
}));

export const lureTipsRelations = relations(lureTips, ({ one }) => ({
  lure: one(lures, {
    fields: [lureTips.lureId],
    references: [lures.id],
  }),
  user: one(users, {
    fields: [lureTips.userId],
    references: [users.id],
  }),
  approvedByUser: one(users, {
    fields: [lureTips.approvedBy],
    references: [users.id],
  }),
}));

export const userFavoriteLuresRelations = relations(userFavoriteLures, ({ one }) => ({
  lure: one(lures, {
    fields: [userFavoriteLures.lureId],
    references: [lures.id],
  }),
  user: one(users, {
    fields: [userFavoriteLures.userId],
    references: [users.id],
  }),
}));

// Types for lure database tables
export type LureBrand = typeof lureBrands.$inferSelect;
export type LureCategory = typeof lureCategories.$inferSelect;
export type Lure = typeof lures.$inferSelect;
export type LureReview = typeof lureReviews.$inferSelect;
export type LureImage = typeof lureImages.$inferSelect;
export type LureTip = typeof lureTips.$inferSelect;
export type UserFavoriteLure = typeof userFavoriteLures.$inferSelect;
export type LureFavorite = typeof lureFavorites.$inferSelect;

// Insert schemas for lure database tables
export const insertLureBrandSchema = createInsertSchema(lureBrands);
export const insertLureCategorySchema = createInsertSchema(lureCategories);
export const insertLureSchema = createInsertSchema(lures);
export const insertLureReviewSchema = createInsertSchema(lureReviews);
export const insertLureImageSchema = createInsertSchema(lureImages);
export const insertLureTipSchema = createInsertSchema(lureTips);
export const insertUserFavoriteLureSchema = createInsertSchema(userFavoriteLures);
export const insertLureFavoriteSchema = createInsertSchema(lureFavorites);

// Insert types for lure database tables
export type InsertLureBrand = typeof lureBrands.$inferInsert;
export type InsertLureCategory = typeof lureCategories.$inferInsert;
export type InsertLure = typeof lures.$inferInsert;
export type InsertLureReview = typeof lureReviews.$inferInsert;
export type InsertLureImage = typeof lureImages.$inferInsert;
export type InsertLureTip = typeof lureTips.$inferInsert;
export type InsertUserFavoriteLure = typeof userFavoriteLures.$inferInsert;
export type InsertLureFavorite = typeof lureFavorites.$inferInsert;

// Price tracking system tables
export const lureSources = pgTable("lure_sources", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull(),
  logoUrl: text("logo_url"),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  apiKey: text("api_key"),
  apiEndpoint: text("api_endpoint"),
  affiliation: boolean("affiliation").default(false),
  affiliateCode: text("affiliate_code"),
  parseInstructions: json("parse_instructions"),
  lastScrapedAt: timestamp("last_scraped_at"),
  scrapingFrequencyHours: integer("scraping_frequency_hours").default(12),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
});

export const lurePrices = pgTable("lure_prices", {
  id: serial("id").primaryKey(),
  lureId: integer("lure_id").references(() => lures.id, { onDelete: "cascade" }).notNull(),
  sourceId: integer("source_id").references(() => lureSources.id, { onDelete: "cascade" }).notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  currencyCode: text("currency_code").default("USD").notNull(),
  url: text("url").notNull(),
  inStock: boolean("in_stock").default(true),
  lastCheckedAt: timestamp("last_checked_at").defaultNow().notNull(),
  lowestPriceEver: boolean("lowest_price_ever").default(false),
  externalId: text("external_id"),
  metadata: json("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  // Ensure each lure has only one price entry per source
  unq: unique().on(t.lureId, t.sourceId),
}));

export const lurePriceHistory = pgTable("lure_price_history", {
  id: serial("id").primaryKey(),
  lureId: integer("lure_id").references(() => lures.id, { onDelete: "cascade" }).notNull(),
  sourceId: integer("source_id").references(() => lureSources.id, { onDelete: "cascade" }).notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  currencyCode: text("currency_code").default("USD").notNull(),
  inStock: boolean("in_stock").default(true),
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
});

export const userPriceAlerts = pgTable("user_price_alerts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  lureId: integer("lure_id").references(() => lures.id, { onDelete: "cascade" }).notNull(),
  targetPrice: numeric("target_price", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true),
  emailAlert: boolean("email_alert").default(true),
  smsAlert: boolean("sms_alert").default(false),
  pushAlert: boolean("push_alert").default(true),
  anySource: boolean("any_source").default(true),
  specificSourceId: integer("specific_source_id").references(() => lureSources.id),
  lastTriggeredAt: timestamp("last_triggered_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (t) => ({
  // One active alert per user per lure
  unq: unique().on(t.userId, t.lureId),
}));

export const lureScrapingLogs = pgTable("lure_scraping_logs", {
  id: serial("id").primaryKey(),
  sourceId: integer("source_id").references(() => lureSources.id, { onDelete: "cascade" }).notNull(),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  status: text("status", { enum: ["started", "completed", "failed"] }).default("started").notNull(),
  luresScraped: integer("lures_scraped").default(0),
  pricesUpdated: integer("prices_updated").default(0),
  errorMessage: text("error_message"),
  logDetails: json("log_details"),
});

// Lure click tracking for analytics
export const lureClickTracking = pgTable("lure_click_tracking", {
  id: serial("id").primaryKey(),
  lureId: integer("lure_id").references(() => lures.id, { onDelete: "cascade" }).notNull(),
  userId: integer("user_id").references(() => users.id),
  sourceId: integer("source_id").references(() => lureSources.id),
  clickType: text("click_type", { enum: ["view", "price_click", "affiliate_click"] }).notNull(),
  userAgent: text("user_agent"),
  ipAddress: text("ip_address"),
  referer: text("referer"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const lureSourcesRelations = relations(lureSources, ({ many, one }) => ({
  prices: many(lurePrices),
  priceHistory: many(lurePriceHistory),
  createdByUser: one(users, {
    fields: [lureSources.createdBy],
    references: [users.id],
  }),
}));

export const lurePricesRelations = relations(lurePrices, ({ one }) => ({
  lure: one(lures, {
    fields: [lurePrices.lureId],
    references: [lures.id],
  }),
  source: one(lureSources, {
    fields: [lurePrices.sourceId],
    references: [lureSources.id],
  }),
}));

export const lurePriceHistoryRelations = relations(lurePriceHistory, ({ one }) => ({
  lure: one(lures, {
    fields: [lurePriceHistory.lureId],
    references: [lures.id],
  }),
  source: one(lureSources, {
    fields: [lurePriceHistory.sourceId],
    references: [lureSources.id],
  }),
}));

export const userPriceAlertsRelations = relations(userPriceAlerts, ({ one }) => ({
  user: one(users, {
    fields: [userPriceAlerts.userId],
    references: [users.id],
  }),
  lure: one(lures, {
    fields: [userPriceAlerts.lureId],
    references: [lures.id],
  }),
  specificSource: one(lureSources, {
    fields: [userPriceAlerts.specificSourceId],
    references: [lureSources.id],
  }),
}));

export const lureScrapingLogsRelations = relations(lureScrapingLogs, ({ one }) => ({
  source: one(lureSources, {
    fields: [lureScrapingLogs.sourceId],
    references: [lureSources.id],
  }),
}));

// Types for price tracking system tables
export type LureSource = typeof lureSources.$inferSelect;
export type LurePrice = typeof lurePrices.$inferSelect;
export type LurePriceHistory = typeof lurePriceHistory.$inferSelect;
export type UserPriceAlert = typeof userPriceAlerts.$inferSelect;
export type LureScrapingLog = typeof lureScrapingLogs.$inferSelect;
export type LureClickTracking = typeof lureClickTracking.$inferSelect;

// Insert types for price tracking system tables
export type InsertLureSource = typeof lureSources.$inferInsert;
export type InsertLurePrice = typeof lurePrices.$inferInsert;
export type InsertLurePriceHistory = typeof lurePriceHistory.$inferInsert;
export type InsertUserPriceAlert = typeof userPriceAlerts.$inferInsert;
export type InsertLureScrapingLog = typeof lureScrapingLogs.$inferInsert;
export type InsertLureClickTracking = typeof lureClickTracking.$inferInsert;

// Insert schemas for price tracking system tables
export const insertLureSourceSchema = createInsertSchema(lureSources);
export const insertLurePriceSchema = createInsertSchema(lurePrices);
export const insertLurePriceHistorySchema = createInsertSchema(lurePriceHistory);
export const insertUserPriceAlertSchema = createInsertSchema(userPriceAlerts);
export const insertLureScrapingLogSchema = createInsertSchema(lureScrapingLogs);
export const insertLureClickTrackingSchema = createInsertSchema(lureClickTracking);

// Select schemas for price tracking system tables
export const selectLureSourceSchema = createSelectSchema(lureSources);
export const selectLurePriceSchema = createSelectSchema(lurePrices);
export const selectLurePriceHistorySchema = createSelectSchema(lurePriceHistory);
export const selectUserPriceAlertSchema = createSelectSchema(userPriceAlerts);
export const selectLureScrapingLogSchema = createSelectSchema(lureScrapingLogs);
export const selectLureClickTrackingSchema = createSelectSchema(lureClickTracking);
export type InsertLureBrand = z.infer<typeof insertLureBrandSchema>;
export type InsertLureCategory = z.infer<typeof insertLureCategorySchema>;
export type InsertLure = z.infer<typeof insertLureSchema>;
export type InsertLureReview = z.infer<typeof insertLureReviewSchema>;
export type InsertLureImage = z.infer<typeof insertLureImageSchema>;
export type InsertLureTip = z.infer<typeof insertLureTipSchema>;
export type InsertUserFavoriteLure = z.infer<typeof insertUserFavoriteLureSchema>;
export type InsertLureFavorite = z.infer<typeof insertLureFavoriteSchema>;

// User notification preferences
export const userNotificationPreferences = pgTable("user_notification_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  // Email notification preferences
  emailNotificationsEnabled: boolean("email_notifications_enabled").default(true),
  emailCreekUpdates: boolean("email_creek_updates").default(true),
  emailFavoriteCreekUpdates: boolean("email_favorite_creek_updates").default(true),
  emailSystemAnnouncements: boolean("email_system_announcements").default(true),
  // SMS notification preferences
  smsNotificationsEnabled: boolean("sms_notifications_enabled").default(false),
  smsCreekUpdates: boolean("sms_creek_updates").default(false),
  smsFavoriteCreekUpdates: boolean("sms_favorite_creek_updates").default(false),
  smsSystemAnnouncements: boolean("sms_system_announcements").default(false),
  // In-app notification preferences
  inAppNotificationsEnabled: boolean("in_app_notifications_enabled").default(true),
  inAppCreekUpdates: boolean("in_app_creek_updates").default(true),
  inAppFavoriteCreekUpdates: boolean("in_app_favorite_creek_updates").default(true),
  inAppSystemAnnouncements: boolean("in_app_system_announcements").default(true),
  // Creek alert thresholds
  flowRateAlertThreshold: decimal("flow_rate_alert_threshold", { precision: 10, scale: 2 }),
  depthAlertThreshold: decimal("depth_alert_threshold", { precision: 10, scale: 2 }),
  // Update frequency settings
  alertFrequency: text("alert_frequency").default("immediate"), // immediate, hourly, daily
  alertQuietHoursStart: text("alert_quiet_hours_start"),
  alertQuietHoursEnd: text("alert_quiet_hours_end"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relationships
export const userNotificationPreferencesRelations = relations(userNotificationPreferences, ({ one }) => ({
  user: one(users, {
    fields: [userNotificationPreferences.userId],
    references: [users.id],
  }),
}));

// Types
export type UserNotificationPreference = typeof userNotificationPreferences.$inferSelect;
export type InsertUserNotificationPreference = typeof userNotificationPreferences.$inferInsert;

// Route-based SEO Management
export const routeSeoSettings = pgTable("route_seo_settings", {
  id: serial("id").primaryKey(),
  route: text("route").notNull().unique(),
  title: text("title").notNull(),
  metaDescription: text("meta_description"),
  metaKeywords: text("meta_keywords"),
  ogTitle: text("og_title"),
  ogDescription: text("og_description"),
  ogImage: text("og_image"),
  twitterTitle: text("twitter_title"),
  twitterDescription: text("twitter_description"),
  twitterImage: text("twitter_image"),
  canonicalUrl: text("canonical_url"),
  structuredData: json("structured_data"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
  updatedBy: integer("updated_by").references(() => users.id),
});

export const routeSeoSettingsRelations = relations(routeSeoSettings, ({ one }) => ({
  creator: one(users, {
    fields: [routeSeoSettings.createdBy],
    references: [users.id],
  }),
  updater: one(users, {
    fields: [routeSeoSettings.updatedBy],
    references: [users.id],
  }),
}));

export type RouteSeoSettings = typeof routeSeoSettings.$inferSelect;
export type InsertRouteSeoSettings = typeof routeSeoSettings.$inferInsert;

// WordPress integration
export const wordpressConfigs = pgTable("wordpress_configs", {
  id: serial("id").primaryKey(),
  url: text("url"),
  apiPath: text("api_path").default("/wp-json/wp/v2"),
  cacheTTL: integer("cache_ttl").default(3600), // 1 hour in seconds
  enableCaching: boolean("enable_caching").default(true),
  featuredImageSize: text("featured_image_size").default("large"),
  excludedCategories: text("excluded_categories"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by").references(() => users.id),
});

export type WordpressConfig = typeof wordpressConfigs.$inferSelect;
export type InsertWordpressConfig = typeof wordpressConfigs.$inferInsert;
export const insertWordpressConfigSchema = createInsertSchema(wordpressConfigs);
export const selectWordpressConfigSchema = createSelectSchema(wordpressConfigs);

export const insertRouteSeoSettingsSchema = createInsertSchema(routeSeoSettings, {
  route: z.string().min(1, "Route is required"),
  title: z.string().min(1, "Title is required"),
  metaDescription: z.string().optional(),
  metaKeywords: z.string().optional(),
  ogTitle: z.string().optional(),
  ogDescription: z.string().optional(),
  ogImage: z.string().optional(),
  twitterTitle: z.string().optional(),
  twitterDescription: z.string().optional(),
  twitterImage: z.string().optional(),
  canonicalUrl: z.string().optional(),
});

export const selectRouteSeoSettingsSchema = createSelectSchema(routeSeoSettings);

// Schemas
export const insertUserNotificationPreferenceSchema = createInsertSchema(userNotificationPreferences);
export const selectUserNotificationPreferenceSchema = createSelectSchema(userNotificationPreferences);

export const insertUserSchema = createInsertSchema(users);
// Cron jobs
export const cronJobs = pgTable('cron_jobs', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  schedule: text('schedule').notNull(),
  command: text('command').notNull(),
  is_active: boolean('is_active').default(true),
  last_run: timestamp('last_run', { mode: 'date', withTimezone: true }),
  created_at: timestamp('created_at', { mode: 'date', withTimezone: true }).defaultNow(),
  updated_at: timestamp('updated_at', { mode: 'date', withTimezone: true }).defaultNow(),
});

export type CronJob = typeof cronJobs.$inferSelect;
export type InsertCronJob = typeof cronJobs.$inferInsert;
export const insertCronJobSchema = createInsertSchema(cronJobs);
export const selectCronJobSchema = createSelectSchema(cronJobs);

// Weather alerts types and schema
export type WeatherAlert = typeof weatherAlerts.$inferSelect;
export type InsertWeatherAlert = typeof weatherAlerts.$inferInsert;
export const insertWeatherAlertSchema = createInsertSchema(weatherAlerts);
export const selectWeatherAlertSchema = createSelectSchema(weatherAlerts);

// StrikeTime horoscope types and schema
export type StrikeTimeHoroscope = typeof strikeTimeHoroscopes.$inferSelect;
export type InsertStrikeTimeHoroscope = typeof strikeTimeHoroscopes.$inferInsert;
export const insertStrikeTimeHoroscopeSchema = createInsertSchema(strikeTimeHoroscopes);
export const selectStrikeTimeHoroscopeSchema = createSelectSchema(strikeTimeHoroscopes);

// User location types and schema
export type UserLocation = typeof userLocations.$inferSelect;
export type InsertUserLocation = typeof userLocations.$inferInsert;
export const insertUserLocationSchema = createInsertSchema(userLocations);
export const selectUserLocationSchema = createSelectSchema(userLocations);

// Relations for StrikeTime tables
export const strikeTimeHoroscopesRelations = relations(strikeTimeHoroscopes, ({ one }) => ({
  creek: one(creeks, {
    fields: [strikeTimeHoroscopes.creekId],
    references: [creeks.id],
  }),
}));

export const userLocationsRelations = relations(userLocations, ({ one }) => ({
  user: one(users, {
    fields: [userLocations.userId],
    references: [users.id],
  }),
  creek: one(creeks, {
    fields: [userLocations.creekId],
    references: [creeks.id],
  }),
}));

// Trip Tracking System Tables

// Main trips table
export const trips = pgTable("trips", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  startDateTime: timestamp("start_date_time").notNull(),
  endDateTime: timestamp("end_date_time"),
  status: text("status").default("planned").notNull(),
  isPublic: boolean("is_public").default(true).notNull(),
  difficulty: text("difficulty"),
  tags: text("tags").array(),
  equipment: text("equipment").array(),
  notes: text("notes"),
  photoUrls: text("photo_urls").array(),
  viewCount: integer("view_count").default(0),
  likeCount: integer("like_count").default(0),
  creekId: integer("creek_id").references(() => creeks.id),
  // Privacy settings for different data types
  routePrivacy: text("route_privacy").default("public").notNull(), // "public", "private", "friends"
  catchPrivacy: text("catch_privacy").default("public").notNull(), // "public", "private", "friends"
  locationPrivacy: text("location_privacy").default("public").notNull(), // "public", "private", "friends"
  detailsPrivacy: text("details_privacy").default("public").notNull(), // "public", "private", "friends"
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Trip waypoints for trail/route tracking
export const tripWaypoints = pgTable("trip_waypoints", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  latitude: numeric("latitude", { precision: 10, scale: 8 }).notNull(),
  longitude: numeric("longitude", { precision: 11, scale: 8 }).notNull(),
  elevation: numeric("elevation", { precision: 8, scale: 2 }), // in feet
  timestamp: timestamp("timestamp").notNull(),
  type: text("type").notNull(),
  name: text("name"), // Optional waypoint name
  notes: text("notes"), // Notes for this waypoint
  order: integer("order").notNull(), // Order of waypoint in trail
});

// Individual catches on trips
export const tripCatches = pgTable("trip_catches", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  species: text("species").notNull(),
  length: numeric("length", { precision: 5, scale: 2 }),
  weight: numeric("weight", { precision: 6, scale: 2 }),
  lureUsed: text("lure_used"),
  baitUsed: text("bait_used"),
  description: text("description"),
  weatherConditions: text("weather_conditions"),
  waterConditions: text("water_conditions"),
  photoUrls: text("photo_urls").array(),
  isReleased: boolean("is_released").default(true),
  caughtAt: timestamp("caught_at").defaultNow(),
  latitude: numeric("latitude", { precision: 10, scale: 8 }),
  longitude: numeric("longitude", { precision: 11, scale: 8 }),
});

// Trip statistics and analytics
export const tripStatistics = pgTable("trip_statistics", {
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  totalCatches: integer("total_catches").default(0),
  totalDistance: numeric("total_distance", { precision: 10, scale: 2 }), // in miles
  totalDuration: integer("total_duration"), // in minutes
  averageSpeed: numeric("average_speed", { precision: 6, scale: 2 }), // mph
  elevationGain: numeric("elevation_gain", { precision: 8, scale: 2 }), // feet
  elevationLoss: numeric("elevation_loss", { precision: 8, scale: 2 }),
  uniqueSpeciesCaught: integer("unique_species_caught").default(0),
  averageCatchWeight: numeric("average_catch_weight", { precision: 5, scale: 2 }),
  maxCatchWeight: numeric("max_catch_weight", { precision: 5, scale: 2 }),
  averageTemperature: numeric("average_temperature", { precision: 5, scale: 2 }),
  weather: text("weather"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Trip likes for social features
export const tripLikes = pgTable("trip_likes", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  unique: unique().on(table.tripId, table.userId),
}));

// Trip comments for community engagement
export const tripComments = pgTable("trip_comments", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const tripsRelations = relations(trips, ({ one, many }) => ({
  user: one(users, {
    fields: [trips.userId],
    references: [users.id],
  }),
  creek: one(creeks, {
    fields: [trips.creekId],
    references: [creeks.id],
  }),
  waypoints: many(tripWaypoints),
  catches: many(tripCatches),
  statistics: one(tripStatistics, {
    fields: [trips.id],
    references: [tripStatistics.tripId],
  }),
  likes: many(tripLikes),
  comments: many(tripComments),
}));

export const tripWaypointsRelations = relations(tripWaypoints, ({ one, many }) => ({
  trip: one(trips, {
    fields: [tripWaypoints.tripId],
    references: [trips.id],
  }),
  catches: many(tripCatches),
}));

export const tripCatchesRelations = relations(tripCatches, ({ one }) => ({
  trip: one(trips, {
    fields: [tripCatches.tripId],
    references: [trips.id],
  }),
}));

export const tripStatisticsRelations = relations(tripStatistics, ({ one }) => ({
  trip: one(trips, {
    fields: [tripStatistics.tripId],
    references: [trips.id],
  }),
}));

export const tripLikesRelations = relations(tripLikes, ({ one }) => ({
  trip: one(trips, {
    fields: [tripLikes.tripId],
    references: [trips.id],
  }),
  user: one(users, {
    fields: [tripLikes.userId],
    references: [users.id],
  }),
}));

export const tripCommentsRelations = relations(tripComments, ({ one, many }) => ({
  trip: one(trips, {
    fields: [tripComments.tripId],
    references: [trips.id],
  }),
  user: one(users, {
    fields: [tripComments.userId],
    references: [users.id],
  }),
}));


// Types
export type Trip = typeof trips.$inferSelect;
export type TripWaypoint = typeof tripWaypoints.$inferSelect;
export type TripCatch = typeof tripCatches.$inferSelect;
export type TripStatistics = typeof tripStatistics.$inferSelect;
export type TripLike = typeof tripLikes.$inferSelect;
export type TripComment = typeof tripComments.$inferSelect;

// Insert schemas
export const insertTripSchema = createInsertSchema(trips, {
  title: z.string().min(1, "Title is required"),
  startDateTime: z.string().transform((val) => new Date(val)),
  endDateTime: z.string().optional().transform((val) => val ? new Date(val) : undefined),
  isPublic: z.boolean().default(true),
  status: z.enum(["planned", "active", "completed", "cancelled"]).default("planned"),
  difficulty: z.enum(["easy", "moderate", "hard", "expert"]).optional(),
  routePrivacy: z.enum(["public", "private", "friends"]).default("public"),
  catchPrivacy: z.enum(["public", "private", "friends"]).default("public"),
  locationPrivacy: z.enum(["public", "private", "friends"]).default("public"),
  detailsPrivacy: z.enum(["public", "private", "friends"]).default("public"),
}).omit({ id: true, createdAt: true, updatedAt: true, viewCount: true, likeCount: true });

export const insertTripWaypointSchema = createInsertSchema(tripWaypoints, {
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  type: z.enum(["start", "waypoint", "catch", "rest", "end"]).default("waypoint"),
  order: z.number().int().min(0),
  timestamp: z.string().transform((val) => new Date(val)),
}).omit({ id: true });

export const insertTripCatchSchema = createInsertSchema(tripCatches, {
  species: z.string().min(1, "Species is required"),
  length: z.coerce.number().min(0).optional(),
  weight: z.coerce.number().min(0).optional(),
  isReleased: z.boolean().default(true),
  caughtAt: z.string().transform((val) => new Date(val)),
}).omit({ id: true });

export const insertTripCommentSchema = createInsertSchema(tripComments, {
  content: z.string().min(1, "Comment cannot be empty"),
}).omit({ id: true, createdAt: true });


// Insert types
export type InsertTrip = z.infer<typeof insertTripSchema>;
export type InsertTripWaypoint = z.infer<typeof insertTripWaypointSchema>;
export type InsertTripCatch = z.infer<typeof insertTripCatchSchema>;
export type InsertTripComment = z.infer<typeof insertTripCommentSchema>;
export type InsertTripAchievement = z.infer<typeof insertTripAchievementSchema>;
export type InsertUserTripAchievement = z.infer<typeof insertUserTripAchievementSchema>;

// Feature Management System
export const featureCategories = pgTable("feature_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  icon: text("icon"), // For UI icons like 🎣, 👥, etc.
  color: text("color"), // For category color themes
  position: integer("position").default(0), // For ordering
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const platformFeatures = pgTable("platform_features", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").references(() => featureCategories.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status").default("active"), // active, inactive, beta, deprecated
  priority: text("priority").default("medium"), // low, medium, high, critical
  version: text("version"), // Feature version like "v1.0", "v2.1"
  implementationNotes: text("implementation_notes"), // Technical notes
  adminNotes: text("admin_notes"), // Admin-only notes
  userFacing: boolean("user_facing").default(true), // Whether users see this feature
  requiresAuth: boolean("requires_auth").default(false),
  position: integer("position").default(0), // For ordering within category
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations for feature management
export const featureCategoriesRelations = relations(featureCategories, ({ many }) => ({
  features: many(platformFeatures),
}));

export const platformFeaturesRelations = relations(platformFeatures, ({ one }) => ({
  category: one(featureCategories, {
    fields: [platformFeatures.categoryId],
    references: [featureCategories.id],
  }),
}));

// Zod schemas for feature management
export const insertFeatureCategorySchema = createInsertSchema(featureCategories, {
  name: z.string().min(1, "Category name is required"),
  description: z.string().optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
  position: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
}).omit({ id: true, createdAt: true, updatedAt: true });

export const insertPlatformFeatureSchema = createInsertSchema(platformFeatures, {
  name: z.string().min(1, "Feature name is required"),
  description: z.string().optional(),
  status: z.enum(["active", "inactive", "beta", "deprecated"]).default("active"),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  version: z.string().optional(),
  implementationNotes: z.string().optional(),
  adminNotes: z.string().optional(),
  userFacing: z.boolean().default(true),
  requiresAuth: z.boolean().default(false),
  position: z.number().int().min(0).default(0),
}).omit({ id: true, createdAt: true, updatedAt: true });

// Select types
export type FeatureCategory = typeof featureCategories.$inferSelect;
export type PlatformFeature = typeof platformFeatures.$inferSelect;

// Insert types
export type InsertFeatureCategory = z.infer<typeof insertFeatureCategorySchema>;
export type InsertPlatformFeature = z.infer<typeof insertPlatformFeatureSchema>;
