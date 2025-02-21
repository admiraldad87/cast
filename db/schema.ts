import {
  pgTable,
  text,
  serial,
  timestamp,
  boolean,
  integer,
  jsonb,
  unique,
  date,
  decimal,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").unique().notNull(),
  password: text("password").notNull(),
  email: text("email").unique().notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow(),
  isAdmin: boolean("is_admin").default(false),
  emailVerified: boolean("email_verified").default(false),
  verificationToken: text("verification_token"),
  passwordResetToken: text("password_reset_token"),
  passwordResetExpires: timestamp("password_reset_expires"),
  firstCollectionBonusReceived: boolean("first_collection_bonus_received").default(false),
});

export const creators = pgTable("creators", {
  id: serial("id").primaryKey(),
  creator_channel_name: text("creator_channel_name").notNull(),
  creator_channel_description: text("creator_channel_description"),
  creator_channel_youtube: text("creator_channel_youtube"),
  creator_channel_tiktok: text("creator_channel_tiktok"),
  creator_channel_instagram: text("creator_channel_instagram"),
  creator_channel_facebook: text("creator_channel_facebook"),
  creator_channel_x: text("creator_channel_x"),
  creator_type: text("creator_type", { enum: ["bass", "cat", "pan", "mixed"] }).default("mixed"),
  avatarUrl: text("avatar_url"),
  owner_id: integer("owner_id").references(() => users.id, {
    onDelete: "set null",
  }),
  followers: integer("followers").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  // Admin-only fields
  admin_notes: text("admin_notes"),
  internal_rating: integer("internal_rating"),
  content_quality_score: integer("content_quality_score"),
  last_review_date: timestamp("last_review_date"),
  reviewed_by: integer("reviewed_by").references(() => users.id),
});

export const creatorFollowers = pgTable("creator_followers", {
  id: serial("id").primaryKey(),
  creatorId: integer("creator_id")
    .references(() => creators.id, { onDelete: "cascade" })
    .notNull(),
  followerId: integer("follower_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    unqCreatorFollower: unique().on(table.creatorId, table.followerId),
  };
});

// Add to existing relations
export const creatorFollowersRelations = relations(creatorFollowers, ({ one }) => ({
  creator: one(creators, {
    fields: [creatorFollowers.creatorId],
    references: [creators.id],
  }),
  follower: one(users, {
    fields: [creatorFollowers.followerId],
    references: [users.id],
  }),
}));

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").unique().notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const casts = pgTable("casts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  url: text("url").notNull().unique(),
  description: text("description"),
  thumbnailUrl: text("thumbnail_url"),
  creatorId: integer("creator_id").references(() => creators.id),
  userId: integer("user_id").references(() => users.id),
  categoryId: integer("category_id").references(() => categories.id),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow(),
  likes: integer("likes").default(0),
});

export const collections = pgTable("collections", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  coverUrl: text("cover_url"),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  isPublic: boolean("is_public").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const collectionFollows = pgTable("collection_follows", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  collectionId: integer("collection_id")
    .references(() => collections.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const collectionItems = pgTable("collection_items", {
  id: serial("id").primaryKey(),
  collectionId: integer("collection_id")
    .references(() => collections.id)
    .notNull(),
  castId: integer("cast_id")
    .references(() => casts.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  content: text("content").notNull(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  castId: integer("cast_id")
    .references(() => casts.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const menuItems = pgTable("menu_items", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  url: text("url").notNull(),
  icon: text("icon"),
  menuType: text("menu_type").notNull().default("main"),
  permissionLevel: text("permission_level", {
    enum: ["guest", "user", "creator", "admin"],
  })
    .notNull()
    .default("guest"),
  order: integer("order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  parentId: integer("parent_id").references(() => menuItems.id, {
    onDelete: "cascade",
  }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const counties = pgTable(
  "counties",
  {
    id: serial("id").primaryKey(),
    stateCode: text("state_code").notNull(),
    stateName: text("state_name").notNull(),
    countyCode: text("county_code").notNull(),
    countyName: text("county_name").notNull(),
  },
  (table) => {
    return {
      stateCountyUnique: unique().on(table.stateCode, table.countyCode),
    };
  },
);

export const creeks = pgTable("creeks", {
  id: serial("id").primaryKey(),
  usgsId: text("usgs_id").unique().notNull(),
  name: text("name").notNull(),
  description: text("description"),
  countyId: integer("county_id").references(() => counties.id),
  latitude: text("latitude"),
  longitude: text("longitude"),
  lastUpdated: timestamp("last_updated").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  metadata: jsonb("metadata"),
  active: boolean("active").default(true),
});

export const statistics = pgTable("statistics", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  totalCasts: integer("total_casts").notNull(),
  totalCreators: integer("total_creators").notNull(),
  totalCollections: integer("total_collections").notNull(),
  totalUsers: integer("total_users").notNull(),
  totalComments: integer("total_comments").notNull(),
  totalLikes: integer("total_likes").notNull(),
  activeUsers: integer("active_users").notNull(),
  topCategories: jsonb("top_categories").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const blogs = pgTable("blogs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  slug: text("slug").unique().notNull(),
  excerpt: text("excerpt"),
  featuredImage: text("featured_image"),
  categoryId: integer("category_id").references(() => blogCategories.id),
  authorId: integer("author_id").references(() => users.id),
  status: text("status", { enum: ["draft", "published", "archived"] })
    .default("draft")
    .notNull(),
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const blogPermissions = pgTable("blog_permissions", {
  id: serial("id").primaryKey(),
  blogId: integer("blog_id")
    .references(() => blogs.id)
    .notNull(),
  adminAccess: boolean("admin_access").default(true).notNull(),
  creatorAccess: boolean("creator_access").default(false).notNull(),
  userAccess: boolean("user_access").default(false).notNull(),
  guestAccess: boolean("guest_access").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const blogPermissionsRelations = relations(
  blogPermissions,
  ({ one }) => ({
    blog: one(blogs, {
      fields: [blogPermissions.blogId],
      references: [blogs.id],
    }),
  }),
);

export const blogCategories = pgTable("blog_categories", {
  id: serial("id").primaryKey(),
  name: text("name").unique().notNull(),
  description: text("description"),
  slug: text("slug").unique().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const permissions = pgTable("permissions", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type", { enum: ["page", "feature", "resource", "menu", "individual"] }).notNull(),
  resourceId: integer("resource_id"),
  resourceType: text("resource_type"),
  adminAccess: boolean("admin_access").default(true).notNull(),
  creatorAccess: boolean("creator_access").default(false).notNull(),
  userAccess: boolean("user_access").default(false).notNull(),
  guestAccess: boolean("guest_access").default(false).notNull(),
  // Bass Coins related fields for features
  bassCoinsEnabled: boolean("bass_coins_enabled").default(false),
  defaultReward: decimal("default_reward", { precision: 10, scale: 2 }),
  minReward: decimal("min_reward", { precision: 10, scale: 2 }),
  maxReward: decimal("max_reward", { precision: 10, scale: 2 }),
  cooldownMinutes: integer("cooldown_minutes").default(0),
  dailyLimit: integer("daily_limit").default(0),
  weeklyLimit: integer("weekly_limit").default(0),
  monthlyLimit: integer("monthly_limit").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const menuItemsRelations = relations(menuItems, ({ one, many }) => ({
  parent: one(menuItems, {
    fields: [menuItems.parentId],
    references: [menuItems.id],
  }),
  children: many(menuItems),
}));

// Update the creator relations definition
export const creatorRelations = relations(creators, ({ one, many }) => ({
  owner: one(users, {
    fields: [creators.owner_id],
    references: [users.id],
  }),
  casts: many(casts),
  followerRelations: many(creatorFollowers),
}));

export const castsRelations = relations(casts, ({ one, many }) => ({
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
  comments: many(comments),
  collectionItems: many(collectionItems),
}));

export const collectionsRelations = relations(collections, ({ one, many }) => ({
  user: one(users, {
    fields: [collections.userId],
    references: [users.id],
  }),
  items: many(collectionItems),
  followers: many(collectionFollows),
}));

export const collectionItemsRelations = relations(
  collectionItems,
  ({ one }) => ({
    collection: one(collections, {
      fields: [collectionItems.collectionId],
      references: [collections.id],
    }),
    cast: one(casts, {
      fields: [collectionItems.castId],
      references: [casts.id],
    }),
  }),
);

export const commentsRelations = relations(comments, ({ one }) => ({
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  cast: one(casts, {
    fields: [comments.castId],
    references: [casts.id],
  }),
}));

export const creeksRelations = relations(creeks, ({ one }) => ({
  county: one(counties, {
    fields: [creeks.countyId],
    references: [counties.id],
  }),
}));

export const blogCategoriesRelations = relations(
  blogCategories,
  ({ many }) => ({
    blogs: many(blogs),
  }),
);

export const blogsRelations = relations(blogs, ({ one }) => ({
  category: one(blogCategories, {
    fields: [blogs.categoryId],
    references: [blogCategories.id],
  }),
  author: one(users, {
    fields: [blogs.authorId],
    references: [users.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users);
export const selectUserSchema = createSelectSchema(users);
export const insertCastSchema = createInsertSchema(casts);
export const selectCastSchema = createSelectSchema(casts);
export const insertCreatorSchema = createInsertSchema(creators);
export const selectCreatorSchema = createSelectSchema(creators);
export const insertCategorySchema = createInsertSchema(categories);
export const selectCategorySchema = createSelectSchema(categories);
export const insertCommentSchema = createInsertSchema(comments);
export const selectCommentSchema = createSelectSchema(comments);
export const insertCollectionSchema = createInsertSchema(collections);
export const selectCollectionSchema = createSelectSchema(collections);
export const insertCollectionItemSchema = createInsertSchema(collectionItems);
export const selectCollectionItemSchema = createSelectSchema(collectionItems);
export const insertMenuItemSchema = createInsertSchema(menuItems);
export const selectMenuItemSchema = createSelectSchema(menuItems);
export const insertCountySchema = createInsertSchema(counties);
export const selectCountySchema = createSelectSchema(counties);
export const insertCreekSchema = createInsertSchema(creeks);
export const selectCreekSchema = createSelectSchema(creeks);
export const insertStatisticsSchema = createInsertSchema(statistics);
export const selectStatisticsSchema = createSelectSchema(statistics);
export const insertBlogCategorySchema = createInsertSchema(blogCategories);
export const selectBlogCategorySchema = createSelectSchema(blogCategories);
export const insertBlogSchema = createInsertSchema(blogs);
export const selectBlogSchema = createSelectSchema(blogs);

export const insertPermissionSchema = createInsertSchema(permissions).extend({
  bassCoinsEnabled: z.boolean().optional(),
  defaultReward: z.number().min(0).optional(),
  minReward: z.number().min(0).optional(),
  maxReward: z.number().min(0).optional(),
  cooldownMinutes: z.number().min(0).optional(),
  dailyLimit: z.number().min(0).optional(),
  weeklyLimit: z.number().min(0).optional(),
  monthlyLimit: z.number().min(0).optional(),
});
export const selectPermissionSchema = createSelectSchema(permissions);

export const permissionsSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  type: z.enum(["page", "feature", "resource"]),
  resourceId: z.number().optional(),
  resourceType: z.string().optional(),
  adminAccess: z.boolean(),
  creatorAccess: z.boolean(),
  userAccess: z.boolean(),
  guestAccess: z.boolean(),
  bassCoinsEnabled: z.boolean().optional(),
  defaultReward: z.number().min(0).optional(),
  minReward: z.number().min(0).optional(),
  maxReward: z.number().min(0).optional(),
  cooldownMinutes: z.number().min(0).optional(),
  dailyLimit: z.number().min(0).optional(),
  weeklyLimit: z.number().min(0).optional(),
  monthlyLimit: z.number().min(0).optional(),
});

export const permissionsRelations = relations(permissions, ({ many }) => ({
  transactions: many(bassCoinsTransactions),
  //featureStats: many(bassCoinsFeatureStats), //bassCoinsFeatureStats is not defined in original code.
}));

export type User = typeof users.$inferSelect;
export type Cast = typeof casts.$inferSelect;
export type Creator = typeof creators.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type CollectionItem = typeof collectionItems.$inferSelect;
export type MenuItem = typeof menuItems.$inferSelect;
export type County = typeof counties.$inferSelect;
export type Creek = typeof creeks.$inferSelect;
export type Statistics = typeof statistics.$inferSelect;
export type BlogCategory = typeof blogCategories.$inferSelect;
export type Blog = typeof blogs.$inferSelect;
export const featurePermissions = pgTable("feature_permissions", {
  id: serial("id").primaryKey(),
  featureName: text("feature_name").notNull(),
  description: text("description"),
  adminAccess: boolean("admin_access").default(true).notNull(),
  creatorAccess: boolean("creator_access").default(false).notNull(),
  userAccess: boolean("user_access").default(false).notNull(),
  guestAccess: boolean("guest_access").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const pagePermissions = pgTable("page_permissions", {
  id: serial("id").primaryKey(),
  pagePath: text("page_path").notNull(),
  description: text("description"),
  adminAccess: boolean("admin_access").default(true).notNull(),
  creatorAccess: boolean("creator_access").default(false).notNull(),
  userAccess: boolean("user_access").default(false).notNull(),
  guestAccess: boolean("guest_access").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type Permission = typeof permissions.$inferSelect;
export type FeaturePermission = typeof featurePermissions.$inferSelect;
export type PagePermission = typeof pagePermissions.$inferSelect;

export const insertFeaturePermissionSchema =
  createInsertSchema(featurePermissions);
export const selectFeaturePermissionSchema =
  createSelectSchema(featurePermissions);

export const insertPagePermissionSchema = createInsertSchema(pagePermissions);
export const selectPagePermissionSchema = createSelectSchema(pagePermissions);

export const bassCoinsBalance = pgTable("bass_coins_balance", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  balance: decimal("balance", { precision: 10, scale: 2 }).default("0").notNull(),
  lastEarnedAt: timestamp("last_earned_at").defaultNow(),
  todayEarned: decimal("today_earned", { precision: 10, scale: 2 }).default("0"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const bassCoinsTransactions = pgTable("bass_coins_transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  featureId: integer("feature_id")
    .references(() => permissions.id),
  description: text("description").notNull(),
  transactionType: text("transaction_type", {
    enum: ["earned", "spent", "awarded", "deducted"],
  }).notNull(),
  grantedBy: integer("granted_by")
    .references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

export const bassCoinsSettings = pgTable("bass_coins_settings", {
  id: serial("id").primaryKey(),
  maxDailyEarnings: decimal("max_daily_earnings", { precision: 10, scale: 2 }).notNull(),
  defaultFeatureReward: decimal("default_feature_reward", { precision: 10, scale: 2 }).default("1.00"),
  rewardMultiplier: decimal("reward_multiplier", { precision: 10, scale: 2 }).default("1.00"),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by")
    .references(() => users.id)
    .notNull(),
});

export const bassCoinsFeatureRewards = pgTable("bass_coins_feature_rewards", {
  id: serial("id").primaryKey(),
  featureId: integer("feature_id")
    .references(() => permissions.id)
    .notNull(),
  rewardAmount: decimal("reward_amount", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("is_active").default(true),
  cooldownMinutes: integer("cooldown_minutes").default(0),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Add relations
export const bassCoinsBalanceRelations = relations(bassCoinsBalance, ({ one }) => ({
  user: one(users, {
    fields: [bassCoinsBalance.userId],
    references: [users.id],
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

export const bassCoinsFeatureRewardsRelations = relations(bassCoinsFeatureRewards, ({ one }) => ({
  feature: one(permissions, {
    fields: [bassCoinsFeatureRewards.featureId],
    references: [permissions.id],
  }),
}));

// Add Zod schemas for the new tables
export const insertBassCoinsBalanceSchema = createInsertSchema(bassCoinsBalance);
export const selectBassCoinsBalanceSchema = createSelectSchema(bassCoinsBalance);
export const insertBassCoinsTransactionSchema = createInsertSchema(bassCoinsTransactions);
export const selectBassCoinsTransactionSchema = createSelectSchema(bassCoinsTransactions);
export const insertBassCoinsSettingsSchema = createInsertSchema(bassCoinsSettings);
export const selectBassCoinsSettingsSchema = createSelectSchema(bassCoinsSettings);
export const insertBassCoinsFeatureRewardSchema = createInsertSchema(bassCoinsFeatureRewards);
export const selectBassCoinsFeatureRewardSchema = createSelectSchema(bassCoinsFeatureRewards);

// Add types for the new tables
export type BassCoinsBalance = typeof bassCoinsBalance.$inferSelect;
export type BassCoinsTransaction = typeof bassCoinsTransactions.$inferSelect;
export type BassCoinsSettings = typeof bassCoinsSettings.$inferSelect;
export type BassCoinsFeatureReward = typeof bassCoinsFeatureRewards.$inferSelect;


// Add collectionFollows relations
export const collectionFollowsRelations = relations(collectionFollows, ({ one }) => ({
  user: one(users, {
    fields: [collectionFollows.userId],
    references: [users.id],
  }),
  collection: one(collections, {
    fields: [collectionFollows.collectionId],
    references: [collections.id],
  }),
}));

// Add Zod schemas for collection follows
export const insertCollectionFollowSchema = createInsertSchema(collectionFollows);
export const selectCollectionFollowSchema = createSelectSchema(collectionFollows);

// Add type for collection follows
export type CollectionFollow = typeof collectionFollows.$inferSelect;

// Add notifications table
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  type: text("type", {
    enum: ["collection_follow", "bass_coins", "system"],
  }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Add notification relations
export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

// Add notification schemas
export const insertNotificationSchema = createInsertSchema(notifications);
export const selectNotificationSchema = createSelectSchema(notifications);

// Add notification type
export type Notification = typeof notifications.$inferSelect;

// Add site settings table after the bass coins tables
export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  maintenanceMode: boolean("maintenance_mode").default(false).notNull(),
  maintenanceMessage: text("maintenance_message").default("Site is under maintenance").notNull(),
  registrationEnabled: boolean("registration_enabled").default(true).notNull(),
  cacheEnabled: boolean("cache_enabled").default(true).notNull(),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by")
    .references(() => users.id)
    .notNull(),
});

// Add Zod schemas for site settings
export const insertSiteSettingsSchema = createInsertSchema(siteSettings);
export const selectSiteSettingsSchema = createSelectSchema(siteSettings);

// Add type for site settings
export type SiteSettings = typeof siteSettings.$inferSelect;


// Add Tutorial System Tables
export const tutorials = pgTable("tutorials", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  icon: text("icon"),
  totalReward: decimal("total_reward", { precision: 10, scale: 2 }).notNull(),
  status: text("status", { enum: ["draft", "published", "archived"] }).default("draft").notNull(),
  createdBy: integer("created_by").references(() => users.id).notNull(),
  updatedBy: integer("updated_by").references(() => users.id).notNull(),
  requiredRole: text("required_role", { enum: ["guest", "user", "creator", "admin"] }).default("user").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const tutorialSteps = pgTable("tutorial_steps", {
  id: serial("id").primaryKey(),
  tutorialId: integer("tutorial_id").references(() => tutorials.id).notNull(),
  stepNumber: integer("step_number").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  stepType: text("step_type", { enum: ["text", "action", "quiz"] }).default("text").notNull(),
  stepReward: decimal("step_reward", { precision: 10, scale: 2 }),
  actionTarget: text("action_target"), // CSS selector or action identifier
  verificationCriteria: jsonb("verification_criteria"), // JSON object for step completion criteria
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const tutorialProgress = pgTable("tutorial_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tutorialId: integer("tutorial_id").references(() => tutorials.id).notNull(),
  currentStep: integer("current_step").default(1).notNull(),
  completed: boolean("completed").default(false).notNull(),
  rewardClaimed: boolean("reward_claimed").default(false).notNull(),
  startedAt: timestamp("started_at").defaultNow(),
  completedAt: timestamp("completed_at"),
  lastInteractionAt: timestamp("last_interaction_at").defaultNow(),
});

// Add relations for tutorial tables
export const tutorialsRelations = relations(tutorials, ({ one, many }) => ({
  creator: one(users, {
    fields: [tutorials.createdBy],
    references: [users.id],
  }),
  updater: one(users, {
    fields: [tutorials.updatedBy],
    references: [users.id],
  }),
  steps: many(tutorialSteps),
  progress: many(tutorialProgress),
}));

export const tutorialStepsRelations = relations(tutorialSteps, ({ one }) => ({
  tutorial: one(tutorials, {
    fields: [tutorialSteps.tutorialId],
    references: [tutorials.id],
  }),
}));

export const tutorialProgressRelations = relations(tutorialProgress, ({ one }) => ({
  user: one(users, {
    fields: [tutorialProgress.userId],
    references: [users.id],
  }),
  tutorial: one(tutorials, {
    fields: [tutorialProgress.tutorialId],
    references: [tutorials.id],
  }),
}));

// Add Zod schemas for tutorial tables
export const insertTutorialSchema = createInsertSchema(tutorials);
export const selectTutorialSchema = createSelectSchema(tutorials);
export const insertTutorialStepSchema = createInsertSchema(tutorialSteps);
export const selectTutorialStepSchema = createSelectSchema(tutorialSteps);
export const insertTutorialProgressSchema = createInsertSchema(tutorialProgress);
export const selectTutorialProgressSchema = createSelectSchema(tutorialProgress);

// Add types for tutorial tables
export type Tutorial = typeof tutorials.$inferSelect;
export type TutorialStep = typeof tutorialSteps.$inferSelect;
export type TutorialProgress = typeof tutorialProgress.$inferSelect;