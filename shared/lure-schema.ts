import { pgTable, text, integer, decimal, timestamp, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

// Enums for lure categorization
export const lureTypeEnum = pgEnum('lure_type', [
  'spinnerbait',
  'crankbait',
  'jig',
  'topwater',
  'soft_plastic',
  'swimbait',
  'spoon',
  'inline_spinner',
  'buzzbait',
  'chatterbait',
  'frog',
  'popper',
  'jerkbait',
  'tube',
  'worm',
  'grub',
  'other'
]);

export const waterTypeEnum = pgEnum('water_type', [
  'freshwater',
  'saltwater',
  'brackish'
]);

export const depthRangeEnum = pgEnum('depth_range', [
  'surface',
  'shallow', // 0-5 feet
  'medium', // 5-15 feet
  'deep', // 15+ feet
  'all_depths'
]);

export const seasonEnum = pgEnum('season', [
  'spring',
  'summer',
  'fall',
  'winter',
  'all_season'
]);

export const sourceStatusEnum = pgEnum('source_status', [
  'active',
  'inactive',
  'error',
  'rate_limited'
]);

// Lure Sources Table
export const lureSources = pgTable('lure_sources', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  name: text('name').notNull(),
  baseUrl: text('base_url').notNull(),
  apiKey: text('api_key'),
  apiSecret: text('api_secret'),
  status: sourceStatusEnum('status').default('active').notNull(),
  lastSync: timestamp('last_sync'),
  successRate: decimal('success_rate', { precision: 5, scale: 2 }).default('0'),
  totalRequests: integer('total_requests').default(0).notNull(),
  successfulRequests: integer('successful_requests').default(0).notNull(),
  rateLimit: integer('rate_limit').default(100).notNull(), // requests per hour
  isEnabled: boolean('is_enabled').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// Main Lures Table
export const lures = pgTable('lures', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  name: text('name').notNull(),
  brand: text('brand'),
  model: text('model'),
  type: lureTypeEnum('type').notNull(),
  description: text('description'),
  imageUrl: text('image_url'),
  weight: decimal('weight', { precision: 5, scale: 2 }), // in ounces
  length: decimal('length', { precision: 5, scale: 2 }), // in inches
  colors: text('colors').array(), // array of color names
  
  // Usage specifications
  waterType: waterTypeEnum('water_type').array(),
  depthRange: depthRangeEnum('depth_range').array(),
  bestSeasons: seasonEnum('best_seasons').array(),
  targetSpecies: text('target_species').array(),
  
  // Retrieval and technique information
  retrievalTips: text('retrieval_tips'),
  bestConditions: text('best_conditions'),
  effectivenessRating: decimal('effectiveness_rating', { precision: 3, scale: 2 }), // 1-10 scale
  
  // Source tracking
  sourceId: integer('source_id').references(() => lureSources.id),
  externalId: text('external_id'), // ID from the source API
  sourceUrl: text('source_url'), // Direct link to the product
  
  // Admin fields
  isVerified: boolean('is_verified').default(false).notNull(),
  isUserSubmitted: boolean('is_user_submitted').default(false).notNull(),
  submittedByUserId: integer('submitted_by_user_id'),
  moderationNotes: text('moderation_notes'),
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// Lure Prices Table
export const lurePrices = pgTable('lure_prices', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  lureId: integer('lure_id').references(() => lures.id).notNull(),
  sourceId: integer('source_id').references(() => lureSources.id).notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').default('USD').notNull(),
  isInStock: boolean('is_in_stock').default(true).notNull(),
  stockQuantity: integer('stock_quantity'),
  productUrl: text('product_url'),
  lastChecked: timestamp('last_checked').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// Lure Price History Table
export const lurePriceHistory = pgTable('lure_price_history', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  lureId: integer('lure_id').references(() => lures.id).notNull(),
  sourceId: integer('source_id').references(() => lureSources.id).notNull(),
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  currency: text('currency').default('USD').notNull(),
  priceChange: decimal('price_change', { precision: 10, scale: 2 }), // difference from previous price
  percentageChange: decimal('percentage_change', { precision: 5, scale: 2 }), // percentage change
  isInStock: boolean('is_in_stock').default(true).notNull(),
  recordedAt: timestamp('recorded_at').defaultNow().notNull()
});

// User Price Alerts Table
export const lurePriceAlerts = pgTable('lure_price_alerts', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  userId: integer('user_id').notNull(),
  lureId: integer('lure_id').references(() => lures.id).notNull(),
  targetPrice: decimal('target_price', { precision: 10, scale: 2 }).notNull(),
  alertType: text('alert_type', { enum: ['above', 'below'] }).default('below').notNull(), // Alert when price goes above or below
  isActive: boolean('is_active').default(true).notNull(),
  notificationSent: boolean('notification_sent').default(false).notNull(),
  lastChecked: timestamp('last_checked').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  triggeredAt: timestamp('triggered_at')
});

// Lure Reviews/Comments Table
export const lureReviews = pgTable('lure_reviews', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  lureId: integer('lure_id').references(() => lures.id).notNull(),
  userId: integer('user_id').notNull(),
  rating: integer('rating').notNull(), // 1-5 stars
  title: text('title'),
  content: text('content').notNull(),
  usageConditions: text('usage_conditions'), // when/where they used it
  catchSuccess: boolean('catch_success'), // did they catch fish with it
  wouldRecommend: boolean('would_recommend'),
  isVerified: boolean('is_verified').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull()
});

// Source API Logs Table
export const sourceApiLogs = pgTable('source_api_logs', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  sourceId: integer('source_id').references(() => lureSources.id).notNull(),
  endpoint: text('endpoint').notNull(),
  method: text('method').default('GET').notNull(),
  statusCode: integer('status_code'),
  responseTime: integer('response_time'), // in milliseconds
  success: boolean('success').notNull(),
  errorMessage: text('error_message'),
  requestData: text('request_data'), // JSON string of request
  responseData: text('response_data'), // JSON string of response
  createdAt: timestamp('created_at').defaultNow().notNull()
});

// Relations
export const lureSourcesRelations = relations(lureSources, ({ many }) => ({
  lures: many(lures),
  prices: many(lurePrices),
  priceHistory: many(lurePriceHistory),
  apiLogs: many(sourceApiLogs)
}));

export const luresRelations = relations(lures, ({ one, many }) => ({
  source: one(lureSources, {
    fields: [lures.sourceId],
    references: [lureSources.id]
  }),
  prices: many(lurePrices),
  priceHistory: many(lurePriceHistory),
  reviews: many(lureReviews),
  priceAlerts: many(lurePriceAlerts)
}));

export const lurePricesRelations = relations(lurePrices, ({ one }) => ({
  lure: one(lures, {
    fields: [lurePrices.lureId],
    references: [lures.id]
  }),
  source: one(lureSources, {
    fields: [lurePrices.sourceId],
    references: [lureSources.id]
  })
}));

export const lurePriceHistoryRelations = relations(lurePriceHistory, ({ one }) => ({
  lure: one(lures, {
    fields: [lurePriceHistory.lureId],
    references: [lures.id]
  }),
  source: one(lureSources, {
    fields: [lurePriceHistory.sourceId],
    references: [lureSources.id]
  })
}));

export const lurePriceAlertsRelations = relations(lurePriceAlerts, ({ one }) => ({
  lure: one(lures, {
    fields: [lurePriceAlerts.lureId],
    references: [lures.id]
  })
}));

export const lureReviewsRelations = relations(lureReviews, ({ one }) => ({
  lure: one(lures, {
    fields: [lureReviews.lureId],
    references: [lures.id]
  })
}));

export const sourceApiLogsRelations = relations(sourceApiLogs, ({ one }) => ({
  source: one(lureSources, {
    fields: [sourceApiLogs.sourceId],
    references: [lureSources.id]
  })
}));

// Type exports
export type LureSource = typeof lureSources.$inferSelect;
export type InsertLureSource = typeof lureSources.$inferInsert;

export type Lure = typeof lures.$inferSelect;
export type InsertLure = typeof lures.$inferInsert;

export type LurePrice = typeof lurePrices.$inferSelect;
export type InsertLurePrice = typeof lurePrices.$inferInsert;

export type LurePriceHistory = typeof lurePriceHistory.$inferSelect;
export type InsertLurePriceHistory = typeof lurePriceHistory.$inferInsert;

export type LurePriceAlert = typeof lurePriceAlerts.$inferSelect;
export type InsertLurePriceAlert = typeof lurePriceAlerts.$inferInsert;

export type LureReview = typeof lureReviews.$inferSelect;
export type InsertLureReview = typeof lureReviews.$inferInsert;

export type SourceApiLog = typeof sourceApiLogs.$inferSelect;
export type InsertSourceApiLog = typeof sourceApiLogs.$inferInsert;

// Zod schemas for validation
export const insertLureSourceSchema = createInsertSchema(lureSources);
export const selectLureSourceSchema = createSelectSchema(lureSources);

export const insertLureSchema = createInsertSchema(lures);
export const selectLureSchema = createSelectSchema(lures);

export const insertLurePriceSchema = createInsertSchema(lurePrices);
export const selectLurePriceSchema = createSelectSchema(lurePrices);

export const insertLurePriceHistorySchema = createInsertSchema(lurePriceHistory);
export const selectLurePriceHistorySchema = createSelectSchema(lurePriceHistory);

export const insertLurePriceAlertSchema = createInsertSchema(lurePriceAlerts);
export const selectLurePriceAlertSchema = createSelectSchema(lurePriceAlerts);

export const insertLureReviewSchema = createInsertSchema(lureReviews);
export const selectLureReviewSchema = createSelectSchema(lureReviews);

export const insertSourceApiLogSchema = createInsertSchema(sourceApiLogs);
export const selectSourceApiLogSchema = createSelectSchema(sourceApiLogs);