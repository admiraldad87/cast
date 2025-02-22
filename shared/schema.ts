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

// Add Tutorial schema with support for modal-based tutorials
export const insertTutorialSchema = createInsertSchema(tutorials).extend({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  icon: z.string().optional(),
  totalReward: z.string().min(1, "Reward must be specified"), // Changed to string for Drizzle compatibility
  requiredRole: z.enum(["guest", "user", "creator", "admin"]),
  status: z.enum(["draft", "published", "archived"]),
  isOnboarding: z.boolean().default(false),
  autoStart: z.boolean().default(false),
  triggerCondition: z.string().optional(),
});

// Add TutorialStep schema
export const tutorialStepSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().min(1, "Content is required"),
  stepType: z.enum(["text", "action", "microreward", "completion"]),
  actionTarget: z.string().optional(),
  verificationCriteria: z.object({
    type: z.string(),
    element: z.string(),
  }).optional(),
  stepReward: z.string().optional(), // Changed to string for Drizzle compatibility
  icon: z.string().optional(),
  highlightElement: z.string().optional(),
  modalConfig: z.object({
    position: z.enum(["center", "top", "bottom", "left", "right"]).optional(),
    size: z.enum(["small", "medium", "large"]).optional(),
    backdrop: z.boolean().optional(),
  }).optional(),
});

export const insertTutorialStepSchema = createInsertSchema(tutorialSteps).extend(tutorialStepSchema.shape);

// Re-export insert schemas
export {
  insertBassCoinsFeatureRewardSchema,
  insertBassCoinsTransactionSchema,
} from "@db/schema";

export type InsertTutorial = z.infer<typeof insertTutorialSchema>;
export type InsertTutorialStep = z.infer<typeof insertTutorialStepSchema>;
export type TutorialStepData = z.infer<typeof tutorialStepSchema>;