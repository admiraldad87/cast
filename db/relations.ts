// This file contains drizzle-orm relation definitions 
// Split from schema to avoid circular dependencies

import { relations, eq, sql } from "drizzle-orm";
import {
  users,
  creators,
  casts,
  comments,
  awards,
  awardTypes,
  commentVotes,
  creatorFollowers,
} from "./schema";

// Define award relations with conditional joins based on resource type
export const awardRelations = relations(awards, ({ one }) => ({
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

// Define extra relation for finding awards by resource type = "comment"
export const commentAwardLookup = relations(comments, ({ many }) => ({
  awards: many(awards),
}));

// Define extra relation for finding awards by resource type = "cast"
export const castAwardLookup = relations(casts, ({ many }) => ({
  awards: many(awards),
}));

// The relations can be imported in index.ts after all schema imports