import { pgTable, serial, text, integer, timestamp, json, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { relations } from 'drizzle-orm';
import { z } from 'zod';

// Enums for creek report fields
export const waterLevelEnum = pgEnum('water_level', [
  'very_low',
  'low',
  'normal', 
  'high',
  'very_high',
  'flooding'
]);

export const waterclarityEnum = pgEnum('water_clarity', [
  'crystal_clear',
  'clear',
  'slightly_murky',
  'murky',
  'very_murky',
  'opaque'
]);

export const flowRateEnum = pgEnum('flow_rate', [
  'stagnant',
  'very_slow',
  'slow',
  'moderate',
  'fast',
  'very_fast',
  'rapid'
]);

export const debrisEnum = pgEnum('debris', [
  'none',
  'minimal',
  'moderate',
  'significant',
  'heavy'
]);

export const fishActivityEnum = pgEnum('fish_activity', [
  'none',
  'low',
  'moderate',
  'high',
  'jumping'
]);

export const wildlifePresenceEnum = pgEnum('wildlife_presence', [
  'none',
  'birds',
  'small_mammals',
  'large_mammals',
  'reptiles',
  'multiple'
]);

export const pollutionObservedEnum = pgEnum('pollution_observed', [
  'none',
  'trash',
  'chemical',
  'algae_bloom',
  'other'
]);

export const reportStatusEnum = pgEnum('report_status', [
  'pending',
  'verified',
  'rejected',
  'disputed'
]);

export const creekReportReactionEnum = pgEnum('creek_report_reaction', [
  'like',
  'helpful',
  'accurate',
  'inaccurate'
]);

export const creekReportBadgeTypeEnum = pgEnum('creek_report_badge_type', [
  'total',
  'verified',
  'helpful'
]);

// Creek Reports Table
export const creekReports = pgTable('creek_reports', {
  id: serial('id').primaryKey(),
  userId: integer('user_id'), // Nullable for anonymous reports
  creekId: integer('creek_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at'),
  imageUrl: text('image_url').notNull(),
  waterLevel: waterLevelEnum('water_level').notNull(),
  waterClarity: waterclarityEnum('water_clarity').notNull(),
  flowRate: flowRateEnum('flow_rate').notNull(),
  debris: debrisEnum('debris').notNull(),
  fishActivity: fishActivityEnum('fish_activity'),
  wildlifePresence: wildlifePresenceEnum('wildlife_presence'),
  pollutionObserved: pollutionObservedEnum('pollution_observed'),
  notes: text('notes'),
  locationData: json('location_data').$type<{latitude?: string, longitude?: string}>(),
  status: reportStatusEnum('status').default('pending').notNull(),
  verificationDetails: json('verification_details').$type<Record<string, any>>(),
  accuracyScore: integer('accuracy_score'),
  rewardGranted: boolean('reward_granted').default(false),
  rewardAmount: integer('reward_amount').default(0),
  rewardDate: timestamp('reward_date'),
  reactionCount: integer('reaction_count').default(0),
  helpfulCount: integer('helpful_count').default(0)
});

// Creek Report Reactions Table (likes, helpful marks, etc.)
export const creekReportReactions = pgTable('creek_report_reactions', {
  id: serial('id').primaryKey(),
  reportId: integer('report_id').notNull(),
  userId: integer('user_id').notNull(),
  reactionType: creekReportReactionEnum('reaction_type').notNull(),
  createdAt: timestamp('created_at').defaultNow()
});

// Creek Report Badges (awarded for report milestones)
export const creekReportBadges = pgTable('creek_report_badges', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  requiredReports: integer('required_reports'),
  reportType: creekReportBadgeTypeEnum('report_type').default('total'),
  bassCoinsReward: integer('bass_coins_reward').default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at'),
  isActive: boolean('is_active').default(true)
});

// User Creek Report Badges (tracks which badges users have earned)
export const userCreekReportBadges = pgTable('user_creek_report_badges', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull(),
  badgeId: integer('badge_id').notNull(),
  awardedAt: timestamp('awarded_at').defaultNow(),
  bassCoinsAwarded: integer('bass_coins_awarded').default(0)
});

// Define relations
export const creekReportsRelations = relations(creekReports, ({ one }) => ({
  user: one('users', {
    fields: [creekReports.userId],
    references: ['id']
  }),
  creek: one('creeks', {
    fields: [creekReports.creekId],
    references: ['id']
  })
}));

export const creekReportReactionsRelations = relations(creekReportReactions, ({ one }) => ({
  report: one(creekReports, {
    fields: [creekReportReactions.reportId],
    references: [creekReports.id]
  }),
  user: one('users', {
    fields: [creekReportReactions.userId],
    references: ['id']
  })
}));

export const creekReportBadgesRelations = relations(creekReportBadges, ({ many }) => ({
  userBadges: many(userCreekReportBadges)
}));

export const userCreekReportBadgesRelations = relations(userCreekReportBadges, ({ one }) => ({
  user: one('users', {
    fields: [userCreekReportBadges.userId],
    references: ['id']
  }),
  badge: one(creekReportBadges, {
    fields: [userCreekReportBadges.badgeId],
    references: [creekReportBadges.id]
  })
}));

// Define types
export type CreekReport = typeof creekReports.$inferSelect;
export type InsertCreekReport = typeof creekReports.$inferInsert;
export type CreekReportReaction = typeof creekReportReactions.$inferSelect;
export type InsertCreekReportReaction = typeof creekReportReactions.$inferInsert;
export type CreekReportBadge = typeof creekReportBadges.$inferSelect;
export type InsertCreekReportBadge = typeof creekReportBadges.$inferInsert;
export type UserCreekReportBadge = typeof userCreekReportBadges.$inferSelect;
export type InsertUserCreekReportBadge = typeof userCreekReportBadges.$inferInsert;

// Define schemas for validation
export const insertCreekReportSchema = createInsertSchema(creekReports);
export const insertCreekReportReactionSchema = createInsertSchema(creekReportReactions);
export const insertCreekReportBadgeSchema = createInsertSchema(creekReportBadges);
export const insertUserCreekReportBadgeSchema = createInsertSchema(userCreekReportBadges);

export const selectCreekReportSchema = createSelectSchema(creekReports);
export const selectCreekReportReactionSchema = createSelectSchema(creekReportReactions);
export const selectCreekReportBadgeSchema = createSelectSchema(creekReportBadges);
export const selectUserCreekReportBadgeSchema = createSelectSchema(userCreekReportBadges);