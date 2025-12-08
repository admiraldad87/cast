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
  sql,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import type { InferModel } from "drizzle-orm";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").unique().notNull(),
  password: text("password").notNull(),
  email: text("email").unique().notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  isAdmin: boolean("is_admin").default(false),
  emailVerified: boolean("email_verified").default(false),
  verificationToken: text("verification_token"),
  passwordResetToken: text("password_reset_token"),
  passwordResetExpires: timestamp("password_reset_expires"),
  role: text("role").default("user"),
  firstCollectionBonusReceived: boolean("first_collection_bonus_received").default(false),
  // SMS and notification fields
  phoneNumber: text("phone_number"),
  phoneVerified: boolean("phone_verified").default(false),
  // Social login fields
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
  themeId: integer("theme_id"),
  // Leaderboard settings
  excludeFromLeaderboard: boolean("exclude_from_leaderboard").default(false),
});

// Add relations for users
export const usersRelations = relations(users, ({ many }) => ({
  castLikes: many(userCastLikes),
}));

// Discussion Forum System (MercuryBB-inspired)
export const forumCategories = pgTable("forum_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  slug: text("slug").notNull().unique(),
  position: integer("position").default(0),
  isVisible: boolean("is_visible").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const forumTopics = pgTable("forum_topics", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").references(() => forumCategories.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  content: text("content").notNull(),
  isPinned: boolean("is_pinned").default(false),
  isLocked: boolean("is_locked").default(false),
  viewCount: integer("view_count").default(0),
  replyCount: integer("reply_count").default(0),
  lastReplyAt: timestamp("last_reply_at"),
  lastReplyUserId: integer("last_reply_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const forumPosts = pgTable("forum_posts", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id").references(() => forumTopics.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  position: integer("position").notNull(),
  isEdited: boolean("is_edited").default(false),
  editedAt: timestamp("edited_at"),
  editedByUserId: integer("edited_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User-Generated Tutorials
export const userTutorials = pgTable("user_tutorials", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  category: text("category").notNull(),
  difficulty: text("difficulty").default("beginner"), // beginner, intermediate, advanced
  estimatedTime: integer("estimated_time"), // minutes
  isPublished: boolean("is_published").default(false),
  isFeatured: boolean("is_featured").default(false),
  viewCount: integer("view_count").default(0),
  likeCount: integer("like_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const tutorialSteps = pgTable("tutorial_steps", {
  id: serial("id").primaryKey(),
  tutorialId: integer("tutorial_id").references(() => userTutorials.id).notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  imageUrl: text("image_url"),
  videoUrl: text("video_url"),
  order: integer("order").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tutorialLikes = pgTable("tutorial_likes", {
  id: serial("id").primaryKey(),
  tutorialId: integer("tutorial_id").references(() => userTutorials.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueTutorialUser: unique().on(table.tutorialId, table.userId),
}));

// Featured Content System
export const featuredContent = pgTable("featured_content", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  contentType: text("content_type").notNull(), // "tutorial", "cast", "creek", "creator", "external"
  contentId: integer("content_id"), // Reference to specific content
  externalUrl: text("external_url"), // For external content
  imageUrl: text("image_url"),
  videoUrl: text("video_url"),
  position: integer("position").default(0),
  isActive: boolean("is_active").default(true),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Catch Submission System
export const catchSubmissions = pgTable("catch_submissions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  creekId: integer("creek_id").references(() => creeks.id),
  species: text("species").notNull(),
  weight: decimal("weight", { precision: 5, scale: 2 }),
  length: decimal("length", { precision: 5, scale: 2 }),
  imageUrl: text("image_url").notNull(),
  additionalImages: jsonb("additional_images").default([]),
  description: text("description"),
  lureUsed: text("lure_used"),
  technique: text("technique"),
  weatherConditions: text("weather_conditions"),
  waterTemperature: decimal("water_temperature", { precision: 4, scale: 1 }),
  coordinates: jsonb("coordinates"), // {lat, lng}
  isVerified: boolean("is_verified").default(false),
  verifiedAt: timestamp("verified_at"),
  verifiedBy: integer("verified_by").references(() => users.id),
  bassCoinsAwarded: integer("bass_coins_awarded").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Enhanced Achievement System
export const achievementCategories = pgTable("achievement_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  iconUrl: text("icon_url"),
  color: text("color").default("#3b82f6"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const achievements = pgTable("achievements", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").references(() => achievementCategories.id).notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  iconUrl: text("icon_url"),
  badgeUrl: text("badge_url"),
  criteria: jsonb("criteria").notNull(), // JSON defining achievement criteria
  bassCoinsReward: integer("bass_coins_reward").default(0),
  isSecret: boolean("is_secret").default(false),
  rarity: text("rarity").default("common"), // common, uncommon, rare, epic, legendary
  createdAt: timestamp("created_at").defaultNow(),
});

export const userAchievements = pgTable("user_achievements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  achievementId: integer("achievement_id").references(() => achievements.id).notNull(),
  progress: jsonb("progress").default({}), // Track progress towards achievement
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  notificationSent: boolean("notification_sent").default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => ({
  uniqueUserAchievement: unique().on(table.userId, table.achievementId),
}));

// Milestone System
export const milestones = pgTable("milestones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  iconUrl: text("icon_url"),
  category: text("category").notNull(), // "fishing", "community", "exploration", "knowledge"
  type: text("type").notNull(), // "count", "streak", "total", "unique"
  targetValue: integer("target_value").notNull(),
  metric: text("metric").notNull(), // "catches", "days_active", "creeks_visited", etc.
  bassCoinsReward: integer("bass_coins_reward").default(0),
  isRepeatable: boolean("is_repeatable").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const userMilestones = pgTable("user_milestones", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  milestoneId: integer("milestone_id").references(() => milestones.id).notNull(),
  currentValue: integer("current_value").default(0),
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  timesCompleted: integer("times_completed").default(0), // For repeatable milestones
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => ({
  uniqueUserMilestone: unique().on(table.userId, table.milestoneId),
}));

// Community Highlights System
export const communityHighlights = pgTable("community_highlights", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  highlightType: text("highlight_type").notNull(), // "catch", "achievement", "milestone", "tutorial", "discussion"
  userId: integer("user_id").references(() => users.id).notNull(),
  contentId: integer("content_id"), // Reference to specific content
  contentType: text("content_type"), // "catch_submission", "achievement", "tutorial", etc.
  imageUrl: text("image_url"),
  isApproved: boolean("is_approved").default(false),
  approvedBy: integer("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  position: integer("position").default(0),
  isActive: boolean("is_active").default(true),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const creatorLevels = pgTable("creator_levels", {
  id: serial("id").primaryKey(),
  level_number: integer("level_number").notNull().unique(),
  name: text("name").notNull(),
  required_casts: integer("required_casts").notNull(),
  required_likes: integer("required_likes").notNull(),
  required_followers: integer("required_followers").notNull(),
  required_quality_score: integer("required_quality_score"),
  perks: jsonb("perks").notNull(),
  badge_url: text("badge_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  active: boolean("active").default(true).notNull(),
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
  username: text("username").unique(),
  userId: integer("user_id").references(() => users.id, {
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
  // Verification fields
  verified: boolean("verified").default(false),
  verification_date: timestamp("verification_date"),
  verified_by: integer("verified_by").references(() => users.id),
  // Platform-specific verification flags
  tiktok_verified: boolean("tiktok_verified").default(false),
  youtube_verified: boolean("youtube_verified").default(false),
  instagram_verified: boolean("instagram_verified").default(false),
  facebook_verified: boolean("facebook_verified").default(false),
  // Creator level reference
  level_id: integer("level_id").references(() => creatorLevels.id),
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
  secondaryUrl: text("secondary_url"),
  description: text("description"),
  thumbnailUrl: text("thumbnail_url"),
  creatorId: integer("creator_id").references(() => creators.id),
  userId: integer("user_id").references(() => users.id),
  categoryId: integer("category_id").references(() => categories.id),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow(),
  likes: integer("likes").default(0),
  views: integer("views").default(0),
  clickThroughs: integer("click_throughs").default(0),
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
  parentId: integer("parent_id")
    .references(() => comments.id),
  isEdited: boolean("is_edited").default(false),
  mentionedUsers: text("mentioned_users").array(),
  upvotes: integer("upvotes").default(0).notNull(),
  downvotes: integer("downvotes").default(0).notNull(),
  sortScore: decimal("sort_score", { precision: 10, scale: 4 }).default("0").notNull(), // For sorting algorithms
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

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

// User Cast Likes - for tracking which users have liked which casts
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
    // Ensure a user can only like a cast once
    userCastUnique: unique().on(table.userId, table.castId),
  };
});

// Define relations for userCastLikes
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
  baselineDepth: text("baseline_depth"),
  baselineFlow: text("baseline_flow"),
  baselineLastUpdated: timestamp("baseline_last_updated"),
});

export const creekFavorites = pgTable("creek_favorites", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  creekId: integer("creek_id").notNull().references(() => creeks.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => {
  return {
    userCreekUnique: unique().on(table.userId, table.creekId),
  };
});

export const creekComments = pgTable("creek_comments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  creekId: integer("creek_id").notNull().references(() => creeks.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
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

// SEO Settings for Routes
export const routeSeoSettings = pgTable("route_seo_settings", {
  id: serial("id").primaryKey(),
  route: text("route").unique().notNull(),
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
  structuredData: jsonb("structured_data"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by").references(() => users.id),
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
export const creatorLevelsRelations = relations(creatorLevels, ({ many }) => ({
  creators: many(creators),
}));

export const creatorRelations = relations(creators, ({ one, many }) => ({
  owner: one(users, {
    fields: [creators.userId],
    references: [users.id],
  }),
  level: one(creatorLevels, {
    fields: [creators.level_id],
    references: [creatorLevels.id],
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
  likes: many(userCastLikes),
}));

export const collectionsRelations = relations(collections, ({ one, many }) => ({
  user: one(users, {
    fields: [collections.userId],
    references: [users.id],
  }),
  owner: one(users, {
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

export const commentsRelations = relations(comments, ({ one, many }) => ({
  owner: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  cast: one(casts, {
    fields: [comments.castId],
    references: [casts.id],
  }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
  }),
  replies: many(comments, { relationName: 'parent' }),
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

export const creekFavoritesRelations = relations(creekFavorites, ({ one }) => ({
  creek: one(creeks, {
    fields: [creekFavorites.creekId],
    references: [creeks.id],
  }),
  user: one(users, {
    fields: [creekFavorites.userId],
    references: [users.id],
  }),
}));

export const creekCommentsRelations = relations(creekComments, ({ one }) => ({
  creek: one(creeks, {
    fields: [creekComments.creekId],
    references: [creeks.id],
  }),
  user: one(users, {
    fields: [creekComments.userId],
    references: [users.id],
  }),
}));

// Relations for route SEO settings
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

// Creek pin system for drag-and-drop favorite creeks
export const creekPins = pgTable("creek_pins", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  creekId: integer("creek_id").notNull().references(() => creeks.id, { onDelete: "cascade" }),
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const creekPinsRelations = relations(creekPins, ({ one }) => ({
  user: one(users, {
    fields: [creekPins.userId],
    references: [users.id],
  }),
  creek: one(creeks, {
    fields: [creekPins.creekId],
    references: [creeks.id],
  }),
}));

export const creeksRelations = relations(creeks, ({ one, many }) => ({
  county: one(counties, {
    fields: [creeks.countyId],
    references: [counties.id],
  }),
  favorites: many(creekFavorites),
  comments: many(creekComments),
  pins: many(creekPins),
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
export const insertCommentVoteSchema = createInsertSchema(commentVotes);
export const selectCommentVoteSchema = createSelectSchema(commentVotes);
export const insertAwardTypeSchema = createInsertSchema(awardTypes);
export const selectAwardTypeSchema = createSelectSchema(awardTypes);
export const insertAwardSchema = createInsertSchema(awards);
export const selectAwardSchema = createSelectSchema(awards);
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
export const insertCreekFavoriteSchema = createInsertSchema(creekFavorites);
export const selectCreekFavoriteSchema = createSelectSchema(creekFavorites);
export const insertCreekCommentSchema = createInsertSchema(creekComments);
export const selectCreekCommentSchema = createSelectSchema(creekComments);
export const insertCreekPinSchema = createInsertSchema(creekPins);
export const selectCreekPinSchema = createSelectSchema(creekPins);
export const insertStatisticsSchema = createInsertSchema(statistics);
export const selectStatisticsSchema = createSelectSchema(statistics);
export const insertBlogCategorySchema = createInsertSchema(blogCategories);
export const selectBlogCategorySchema = createSelectSchema(blogCategories);
export const insertBlogSchema = createInsertSchema(blogs);
export const selectBlogSchema = createSelectSchema(blogs);
export const insertUserCastLikeSchema = createInsertSchema(userCastLikes);
export const selectUserCastLikeSchema = createSelectSchema(userCastLikes);
export const insertRouteSeoSettingsSchema = createInsertSchema(routeSeoSettings);
export const selectRouteSeoSettingsSchema = createSelectSchema(routeSeoSettings);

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
export type CreekFavorite = typeof creekFavorites.$inferSelect;
export type CreekComment = typeof creekComments.$inferSelect;
export type CreekPin = typeof creekPins.$inferSelect;
export type Statistics = typeof statistics.$inferSelect;
export type BlogCategory = typeof blogCategories.$inferSelect;
export type Blog = typeof blogs.$inferSelect;
export type RouteSeoSettings = typeof routeSeoSettings.$inferSelect;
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
export type CommentVote = typeof commentVotes.$inferSelect;
export type AwardType = typeof awardTypes.$inferSelect;
export type Award = typeof awards.$inferSelect;
export type UserCastLike = typeof userCastLikes.$inferSelect;
export type CreatorLevel = typeof creatorLevels.$inferSelect;

export const insertFeaturePermissionSchema =
  createInsertSchema(featurePermissions);
export const selectFeaturePermissionSchema =
  createSelectSchema(featurePermissions);

export const insertPagePermissionSchema = createInsertSchema(pagePermissions);
export const selectPagePermissionSchema = createSelectSchema(pagePermissions);

export const insertCreatorLevelSchema = createInsertSchema(creatorLevels);
export const selectCreatorLevelSchema = createSelectSchema(creatorLevels);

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

export const featuredCastPromotionSettings = pgTable("featured_cast_promotion_settings", {
  id: serial("id").primaryKey(),
  hours24Price: decimal("hours_24_price", { precision: 10, scale: 2 }).default("700.00").notNull(),
  hours48Price: decimal("hours_48_price", { precision: 10, scale: 2 }).default("1200.00").notNull(),
  hours72Price: decimal("hours_72_price", { precision: 10, scale: 2 }).default("1900.00").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  maxFeaturedCasts: integer("max_featured_casts").default(10).notNull(),
  maxUserFeaturedCasts: integer("max_user_featured_casts").default(3).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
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
  owner: one(users, {
    fields: [bassCoinsBalance.userId],
    references: [users.id],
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

// Add Zod schemas for the featured cast promotion settings
export const insertFeaturedCastPromotionSettingsSchema = createInsertSchema(featuredCastPromotionSettings);
export const selectFeaturedCastPromotionSettingsSchema = createSelectSchema(featuredCastPromotionSettings);

// Add types for the new tables
export type BassCoinsBalance = typeof bassCoinsBalance.$inferSelect;
export type BassCoinsTransaction = typeof bassCoinsTransactions.$inferSelect;
export type BassCoinsSettings = typeof bassCoinsSettings.$inferSelect;
export type BassCoinsFeatureReward = typeof bassCoinsFeatureRewards.$inferSelect;
export type FeaturedCastPromotionSettings = typeof featuredCastPromotionSettings.$inferSelect;

// Creator verification system
export const creatorVerificationRequests = pgTable("creator_verification_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  creatorId: integer("creator_id").notNull().references(() => creators.id, { onDelete: "cascade" }),
  verificationCode: text("verification_code").notNull(),
  status: text("status", { enum: ["pending", "approved", "rejected", "expired", "failed"] }).default("pending").notNull(),
  socialMediaLinks: jsonb("social_media_links").default({}).notNull(),
  adminNotes: text("admin_notes"),
  verifiedAt: timestamp("verified_at"),
  rejectedAt: timestamp("rejected_at"),
  expiredAt: timestamp("expired_at"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  geoLocation: jsonb("geo_location").default({}),
  attemptCount: integer("attempt_count").default(0),
  lastAttemptAt: timestamp("last_attempt_at"),
  verificationData: jsonb("verification_data").default({}),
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

export type CreatorVerificationRequest = typeof creatorVerificationRequests.$inferSelect;
export const insertCreatorVerificationRequestSchema = createInsertSchema(creatorVerificationRequests);
export const selectCreatorVerificationRequestSchema = createSelectSchema(creatorVerificationRequests);


// Add collectionFollows relations
export const collectionFollowsRelations = relations(collectionFollows, ({ one }) => ({
  owner: one(users, {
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
    enum: ["collection_follow", "bass_coins", "system", "creator_follow", "creator_verification", "achievement", "creek_update", "creek_favorite", "creek_favorite_added", "creek_updated"],
  }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Add notification relations
export const notificationsRelations = relations(notifications, ({ one }) => ({
  owner: one(users, {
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

// Roadmap schema for product development tracking
export const roadmapItems = pgTable("roadmap_items", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("planned"), // planned, in-progress, completed
  category: text("category").notNull(),
  priority: integer("priority").notNull().default(100),
  targetQuarter: text("target_quarter"), // e.g., "Q1 2025"
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  createdById: integer("created_by_id").references(() => users.id),
  lastUpdatedById: integer("last_updated_by_id").references(() => users.id),
  approvalStatus: text("approval_status").notNull().default("approved"), // approved, pending, rejected
  isUserSuggestion: boolean("is_user_suggestion").notNull().default(false),
  rejectionReason: text("rejection_reason"),
  reviewedById: integer("reviewed_by_id").references(() => users.id),
  reviewedAt: timestamp("reviewed_at")
});

// Roadmap user feedback and comments
export const roadmapComments = pgTable("roadmap_comments", {
  id: serial("id").primaryKey(),
  roadmapItemId: integer("roadmap_item_id").references(() => roadmapItems.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

// Roadmap votes to prioritize features (one per user per item)
export const roadmapVotes = pgTable("roadmap_votes", {
  id: serial("id").primaryKey(),
  roadmapItemId: integer("roadmap_item_id").references(() => roadmapItems.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow()
});

// Define relationships
export const roadmapItemsRelations = relations(roadmapItems, ({ one, many }) => ({
  creator: one(users, { fields: [roadmapItems.createdById], references: [users.id] }),
  lastUpdatedBy: one(users, { fields: [roadmapItems.lastUpdatedById], references: [users.id] }),
  reviewedBy: one(users, { fields: [roadmapItems.reviewedById], references: [users.id] }),
  comments: many(roadmapComments),
  votes: many(roadmapVotes)
}));

export const roadmapCommentsRelations = relations(roadmapComments, ({ one }) => ({
  roadmapItem: one(roadmapItems, { fields: [roadmapComments.roadmapItemId], references: [roadmapItems.id] }),
  owner: one(users, { fields: [roadmapComments.userId], references: [users.id] })
}));

export const roadmapVotesRelations = relations(roadmapVotes, ({ one }) => ({
  roadmapItem: one(roadmapItems, { fields: [roadmapVotes.roadmapItemId], references: [roadmapItems.id] }),
  owner: one(users, { fields: [roadmapVotes.userId], references: [users.id] })
}));

export const insertRoadmapItemSchema = createInsertSchema(roadmapItems);
export const selectRoadmapItemSchema = createSelectSchema(roadmapItems);
export const insertRoadmapCommentSchema = createInsertSchema(roadmapComments);
export const selectRoadmapCommentSchema = createSelectSchema(roadmapComments);
export const insertRoadmapVoteSchema = createInsertSchema(roadmapVotes);
export const selectRoadmapVoteSchema = createSelectSchema(roadmapVotes);

export type RoadmapItem = typeof roadmapItems.$inferSelect;
export type RoadmapComment = typeof roadmapComments.$inferSelect;
export type RoadmapVote = typeof roadmapVotes.$inferSelect;

// Featured Casts table
export const featuredCasts = pgTable("featured_casts", {
  id: serial("id").primaryKey(),
  castId: integer("cast_id").notNull().references(() => casts.id, { onDelete: 'cascade' }),
  position: integer("position").notNull(),
  isPaid: boolean("is_paid").default(false),
  paidBy: integer("paid_by").references(() => users.id),
  paidAmount: decimal("paid_amount", { precision: 10, scale: 2 }),
  featuredHours: integer("featured_hours"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

export const featuredCastsRelations = relations(featuredCasts, ({ one }) => ({
  cast: one(casts, {
    fields: [featuredCasts.castId],
    references: [casts.id]
  }),
  payer: one(users, {
    fields: [featuredCasts.paidBy],
    references: [users.id]
  })
}));

export const insertFeaturedCastSchema = createInsertSchema(featuredCasts);
export const selectFeaturedCastSchema = createSelectSchema(featuredCasts);
export type FeaturedCast = typeof featuredCasts.$inferSelect;

// Site Notifications (toast-like banner messages for the homepage)
export const siteNotifications = pgTable("site_notifications", {
  id: serial("id").primaryKey(),
  message: text("message").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  bgColor: text("bg_color").default("#FFF9C4"), // Light yellow by default
  priority: integer("priority").default(0),
  startDate: timestamp("start_date").defaultNow(),
  endDate: timestamp("end_date"),
  // Duration options in hours: 6, 12, 24, 48, 72
  expiresIn: integer("expires_in").default(24), // Default to 24 hours
});

// Track which users have dismissed which notifications
export const userDismissedNotifications = pgTable("user_dismissed_notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  notificationId: integer("notification_id").notNull().references(() => siteNotifications.id, { onDelete: "cascade" }),
  dismissedAt: timestamp("dismissed_at").defaultNow(),
});

// Relations for site notifications
export const siteNotificationsRelations = relations(siteNotifications, ({ many }) => ({
  userDismissed: many(userDismissedNotifications),
}));

export const userDismissedNotificationsRelations = relations(userDismissedNotifications, ({ one }) => ({
  user: one(users, { fields: [userDismissedNotifications.userId], references: [users.id] }),
  notification: one(siteNotifications, { fields: [userDismissedNotifications.notificationId], references: [siteNotifications.id] }),
}));

// Create schemas for site notifications
export const insertSiteNotificationSchema = createInsertSchema(siteNotifications);
export const selectSiteNotificationSchema = createSelectSchema(siteNotifications);
export const insertUserDismissedNotificationSchema = createInsertSchema(userDismissedNotifications);
export const selectUserDismissedNotificationSchema = createSelectSchema(userDismissedNotifications);

// Export types
export type SiteNotification = typeof siteNotifications.$inferSelect;
export type UserDismissedNotification = typeof userDismissedNotifications.$inferSelect;

// Tutorial system tables
export const tutorials = pgTable("tutorials", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category"),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const oldTutorialSteps = pgTable("old_tutorial_steps", {
  id: serial("id").primaryKey(),
  tutorialId: integer("tutorial_id").references(() => tutorials.id).notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  stepOrder: integer("step_order").notNull(),
  iconName: text("icon_name"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const userTutorialProgress = pgTable("user_tutorial_progress", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  tutorialId: integer("tutorial_id").references(() => tutorials.id).notNull(),
  currentStep: integer("current_step").default(0),
  completed: boolean("completed").default(false),
  skipped: boolean("skipped").default(false),
  completedAt: timestamp("completed_at"),
  skippedAt: timestamp("skipped_at"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const tutorialsRelations = relations(tutorials, ({ many }) => ({
  steps: many(tutorialSteps),
  userProgress: many(userTutorialProgress),
}));

export const tutorialStepsRelations = relations(tutorialSteps, ({ one }) => ({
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
}));

export const insertTutorialSchema = createInsertSchema(tutorials);
export const selectTutorialSchema = createSelectSchema(tutorials);
export const insertTutorialStepSchema = createInsertSchema(tutorialSteps);
export const selectTutorialStepSchema = createSelectSchema(tutorialSteps);
export const insertUserTutorialProgressSchema = createInsertSchema(userTutorialProgress);
export const selectUserTutorialProgressSchema = createSelectSchema(userTutorialProgress);

export type Tutorial = typeof tutorials.$inferSelect;
export type TutorialStep = typeof tutorialSteps.$inferSelect;
export type UserTutorialProgress = typeof userTutorialProgress.$inferSelect;

// Forum Relations
export const forumCategoriesRelations = relations(forumCategories, ({ many }) => ({
  topics: many(forumTopics),
}));

export const forumTopicsRelations = relations(forumTopics, ({ one, many }) => ({
  category: one(forumCategories, {
    fields: [forumTopics.categoryId],
    references: [forumCategories.id],
  }),
  user: one(users, {
    fields: [forumTopics.userId],
    references: [users.id],
  }),
  lastReplyUser: one(users, {
    fields: [forumTopics.lastReplyUserId],
    references: [users.id],
  }),
  posts: many(forumPosts),
}));

export const forumPostsRelations = relations(forumPosts, ({ one }) => ({
  topic: one(forumTopics, {
    fields: [forumPosts.topicId],
    references: [forumTopics.id],
  }),
  user: one(users, {
    fields: [forumPosts.userId],
    references: [users.id],
  }),
  editedByUser: one(users, {
    fields: [forumPosts.editedByUserId],
    references: [users.id],
  }),
}));

// User Tutorial Relations
export const userTutorialsRelations = relations(userTutorials, ({ one, many }) => ({
  user: one(users, {
    fields: [userTutorials.userId],
    references: [users.id],
  }),
  steps: many(tutorialSteps),
  likes: many(tutorialLikes),
}));

export const tutorialLikesRelations = relations(tutorialLikes, ({ one }) => ({
  tutorial: one(userTutorials, {
    fields: [tutorialLikes.tutorialId],
    references: [userTutorials.id],
  }),
  user: one(users, {
    fields: [tutorialLikes.userId],
    references: [users.id],
  }),
}));

// Catch Submission Relations
export const catchSubmissionsRelations = relations(catchSubmissions, ({ one }) => ({
  user: one(users, {
    fields: [catchSubmissions.userId],
    references: [users.id],
  }),
  creek: one(creeks, {
    fields: [catchSubmissions.creekId],
    references: [creeks.id],
  }),
  verifiedByUser: one(users, {
    fields: [catchSubmissions.verifiedBy],
    references: [users.id],
  }),
}));

// Achievement Relations
export const achievementCategoriesRelations = relations(achievementCategories, ({ many }) => ({
  achievements: many(achievements),
}));

export const achievementsRelations = relations(achievements, ({ one, many }) => ({
  category: one(achievementCategories, {
    fields: [achievements.categoryId],
    references: [achievementCategories.id],
  }),
  userAchievements: many(userAchievements),
}));

export const userAchievementsRelations = relations(userAchievements, ({ one }) => ({
  user: one(users, {
    fields: [userAchievements.userId],
    references: [users.id],
  }),
  achievement: one(achievements, {
    fields: [userAchievements.achievementId],
    references: [achievements.id],
  }),
}));

// Milestone Relations
export const milestonesRelations = relations(milestones, ({ many }) => ({
  userMilestones: many(userMilestones),
}));

export const userMilestonesRelations = relations(userMilestones, ({ one }) => ({
  user: one(users, {
    fields: [userMilestones.userId],
    references: [users.id],
  }),
  milestone: one(milestones, {
    fields: [userMilestones.milestoneId],
    references: [milestones.id],
  }),
}));

// Community Highlights Relations
export const communityHighlightsRelations = relations(communityHighlights, ({ one }) => ({
  user: one(users, {
    fields: [communityHighlights.userId],
    references: [users.id],
  }),
  approvedByUser: one(users, {
    fields: [communityHighlights.approvedBy],
    references: [users.id],
  }),
}));

// Insert Schemas for new tables
export const insertForumCategorySchema = createInsertSchema(forumCategories).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertForumTopicSchema = createInsertSchema(forumTopics).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  viewCount: true,
  replyCount: true,
});

export const insertForumPostSchema = createInsertSchema(forumPosts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  position: true,
});

export const insertUserTutorialSchema = createInsertSchema(userTutorials).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  viewCount: true,
  likeCount: true,
});

export const insertCatchSubmissionSchema = createInsertSchema(catchSubmissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isVerified: true,
  verifiedAt: true,
  verifiedBy: true,
  bassCoinsAwarded: true,
});

export const insertAchievementSchema = createInsertSchema(achievements).omit({
  id: true,
  createdAt: true,
});

export const insertMilestoneSchema = createInsertSchema(milestones).omit({
  id: true,
  createdAt: true,
});

export const insertCommunityHighlightSchema = createInsertSchema(communityHighlights).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isApproved: true,
  approvedBy: true,
  approvedAt: true,
});

// Types for new schemas
export type ForumCategory = typeof forumCategories.$inferSelect;
export type ForumTopic = typeof forumTopics.$inferSelect;
export type ForumPost = typeof forumPosts.$inferSelect;
export type UserTutorial = typeof userTutorials.$inferSelect;
export type CatchSubmission = typeof catchSubmissions.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type Milestone = typeof milestones.$inferSelect;
export type CommunityHighlight = typeof communityHighlights.$inferSelect;