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
  totalReward: z.number().min(0, "Reward must be a positive number"),
  requiredRole: z.enum(["guest", "user", "creator", "admin"]),
  status: z.enum(["draft", "published", "archived"]),
  isOnboarding: z.boolean().default(false), // Flag for onboarding tutorials
  autoStart: z.boolean().default(false), // Whether to start automatically
  triggerCondition: z.string().optional(), // When to show the tutorial
  steps: z.array(z.lazy(() => tutorialStepSchema)).optional(),
});

// Add TutorialStep schema
export const tutorialStepSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().min(1, "Content is required"),
  stepType: z.enum(["text", "action", "microreward", "completion"]), // Updated step types
  actionTarget: z.string().optional(), // For action steps, what element to target
  verificationCriteria: z.object({
    type: z.string(),
    element: z.string(),
  }).optional(),
  stepReward: z.number().min(0).optional(), // For microreward steps
  icon: z.string().optional(), // Lucide icon name for the step
  highlightElement: z.string().optional(), // CSS selector for highlighting UI elements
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