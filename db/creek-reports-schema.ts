import { relations } from "drizzle-orm";
import { pgTable, serial, text, timestamp, integer, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { creeks, users } from "./schema";

// Creek Community Reports Table
export const creekReports = pgTable("creek_reports", {
  id: serial("id").primaryKey(),
  creekId: integer("creek_id").notNull().references(() => creeks.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  
  // Creek condition fields (multiple choice)
  waterLevel: text("water_level", { 
    enum: ["very_low", "low", "normal", "high", "very_high", "flooding"] 
  }).notNull(),
  waterClarity: text("water_clarity", { 
    enum: ["crystal_clear", "clear", "slightly_murky", "murky", "very_murky", "opaque"] 
  }).notNull(),
  flowRate: text("flow_rate", { 
    enum: ["stagnant", "very_slow", "slow", "moderate", "fast", "very_fast", "rapid"] 
  }).notNull(),
  debris: text("debris", { 
    enum: ["none", "minimal", "moderate", "significant", "heavy"] 
  }).notNull(),
  
  // Image of the creek (required)
  imageUrl: text("image_url").notNull(), // Required image of the creek
  
  // Optional additional information
  fishActivity: text("fish_activity", { 
    enum: ["none", "low", "moderate", "high", "jumping"] 
  }),
  wildlifePresence: text("wildlife_presence", {
    enum: ["none", "birds", "small_mammals", "large_mammals", "reptiles", "multiple"]
  }),
  pollutionObserved: text("pollution_observed", {
    enum: ["none", "trash", "chemical", "algae_bloom", "other"]
  }),
  notes: text("notes"), // Additional notes from the reporter
  
  // Verification and rewards
  verifiedBySystem: boolean("verified_by_system").default(false), // Automated verification with weather API
  verifiedByAdmin: boolean("verified_by_admin").default(false),
  verifiedAt: timestamp("verified_at"),
  verifiedByUserId: integer("verified_by_user_id").references(() => users.id),
  status: text("status", { enum: ["pending", "verified", "disputed", "rejected"] }).default("pending").notNull(),
  
  // Location and weather data
  locationData: jsonb("location_data"), // GPS coordinates captured when submitting report
  capturedWeatherData: jsonb("captured_weather_data"), // Weather data captured at submission time
  verificationWeatherData: jsonb("verification_weather_data"), // Weather data from API for verification
  
  // Bass Coins rewards
  accuracyScore: integer("accuracy_score"), // How accurate the report is (0-100)
  rewardGranted: boolean("reward_granted").default(false),
  rewardAmount: integer("reward_amount"),
  rewardDate: timestamp("reward_date"), // To enforce daily limit per creek per user
  
  // Community engagement
  reactionCount: integer("reaction_count").default(0), // Number of reactions from other users
  helpfulCount: integer("helpful_count").default(0), // How many found this report helpful
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Creek Report Reactions (likes, helpful votes, etc.)
export const creekReportReactions = pgTable("creek_report_reactions", {
  id: serial("id").primaryKey(),
  reportId: integer("report_id").notNull().references(() => creekReports.id, { onDelete: "cascade" }),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reactionType: text("reaction_type", { enum: ["like", "helpful", "accurate", "inaccurate"] }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Creek Report Badges - Special achievements for creek reports
export const creekReportBadges = pgTable("creek_report_badges", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url"),
  requiredReports: integer("required_reports").default(1), // Min reports needed to earn this badge
  reportType: text("report_type"), // Specific report type or null for any type
  isActive: boolean("is_active").default(true),
  bassCoinsReward: integer("bass_coins_reward").default(0), // Bass Coins earned when badge is awarded
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User Creek Report Badges - Junction table for users and the badges they've earned
export const userCreekReportBadges = pgTable("user_creek_report_badges", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  badgeId: integer("badge_id").notNull().references(() => creekReportBadges.id, { onDelete: "cascade" }),
  awardedAt: timestamp("awarded_at").defaultNow(),
  bassCoinsAwarded: boolean("bass_coins_awarded").default(false),
});

// Relations
export const creekReportsRelations = relations(creekReports, ({ one }) => ({
  creek: one(creeks, {
    fields: [creekReports.creekId],
    references: [creeks.id],
  }),
  user: one(users, {
    fields: [creekReports.userId],
    references: [users.id],
  }),
  verifiedByUser: one(users, {
    fields: [creekReports.verifiedByUserId],
    references: [users.id],
  }),
}));

export const creekReportReactionsRelations = relations(creekReportReactions, ({ one }) => ({
  report: one(creekReports, {
    fields: [creekReportReactions.reportId],
    references: [creekReports.id],
  }),
  user: one(users, {
    fields: [creekReportReactions.userId],
    references: [users.id],
  }),
}));

export const creekReportBadgesRelations = relations(creekReportBadges, ({ many }) => ({
  userBadges: many(userCreekReportBadges),
}));

export const userCreekReportBadgesRelations = relations(userCreekReportBadges, ({ one }) => ({
  user: one(users, {
    fields: [userCreekReportBadges.userId],
    references: [users.id],
  }),
  badge: one(creekReportBadges, {
    fields: [userCreekReportBadges.badgeId],
    references: [creekReportBadges.id],
  }),
}));

// Types and schemas
export type CreekReport = typeof creekReports.$inferSelect;
export type InsertCreekReport = typeof creekReports.$inferInsert;
export type CreekReportReaction = typeof creekReportReactions.$inferSelect;
export type InsertCreekReportReaction = typeof creekReportReactions.$inferInsert;
export type CreekReportBadge = typeof creekReportBadges.$inferSelect;
export type InsertCreekReportBadge = typeof creekReportBadges.$inferInsert;
export type UserCreekReportBadge = typeof userCreekReportBadges.$inferSelect;
export type InsertUserCreekReportBadge = typeof userCreekReportBadges.$inferInsert;

// Insert schemas
export const insertCreekReportSchema = createInsertSchema(creekReports);
export const insertCreekReportReactionSchema = createInsertSchema(creekReportReactions);
export const insertCreekReportBadgeSchema = createInsertSchema(creekReportBadges);
export const insertUserCreekReportBadgeSchema = createInsertSchema(userCreekReportBadges);

// Select schemas
export const selectCreekReportSchema = createSelectSchema(creekReports);
export const selectCreekReportReactionSchema = createSelectSchema(creekReportReactions);
export const selectCreekReportBadgeSchema = createSelectSchema(creekReportBadges);
export const selectUserCreekReportBadgeSchema = createSelectSchema(userCreekReportBadges);