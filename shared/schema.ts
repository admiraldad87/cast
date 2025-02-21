import { InferModel } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import {
  users,
  permissions,
  bassCoinsSettings,
  bassCoinsFeatureRewards,
  bassCoinsTransactions,
  tutorials,
  tutorialSteps,
  tutorialProgress,
} from "@db/schema";

// Re-export types from db/schema
export type {
  User,
  Permission,
  BassCoinsSettings,
  BassCoinsFeatureReward,
  BassCoinsTransaction,
  Tutorial,
  TutorialStep,
  TutorialProgress,
} from "@db/schema";

// Add Tutorial schema
export const insertTutorialSchema = createInsertSchema(tutorials).extend({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  icon: z.string().optional(),
  totalReward: z.number().min(0, "Reward must be a positive number"),
  requiredRole: z.enum(["guest", "user", "creator", "admin"]),
  status: z.enum(["draft", "published", "archived"]),
});

// Add TutorialStep schema
export const insertTutorialStepSchema = createInsertSchema(tutorialSteps).extend({
  title: z.string().min(1, "Title is required"),
  content: z.string().min(1, "Content is required"),
  stepType: z.enum(["text", "code", "quiz", "action"]),
  actionTarget: z.string().optional(),
  verificationCriteria: z.string().optional(),
  stepReward: z.number().min(0).optional(),
});

// Re-export insert schemas
export {
  insertBassCoinsFeatureRewardSchema,
  insertBassCoinsTransactionSchema,
} from "@db/schema";

export type InsertTutorial = z.infer<typeof insertTutorialSchema>;
export type InsertTutorialStep = z.infer<typeof insertTutorialStepSchema>;