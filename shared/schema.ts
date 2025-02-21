import { InferModel } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import {
  users,
  permissions,
  bassCoinsSettings,
  bassCoinsFeatureRewards,
  bassCoinsTransactions,
  bassCoinsLeaderboard,
  bassCoinsAchievements,
  userAchievements,
  bassCoinsFeatureStats,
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
  BassCoinsLeaderboard,
  BassCoinsAchievement,
  UserAchievement,
  BassCoinsFeatureStats,
  Tutorial,
  TutorialStep,
  TutorialProgress,
} from "@db/schema";

// Re-export insert schemas
export {
  insertBassCoinsFeatureRewardSchema,
  insertBassCoinsTransactionSchema,
  insertBassCoinsAchievementSchema,
  insertTutorialSchema,
  insertTutorialStepSchema,
  insertTutorialProgressSchema,
} from "@db/schema";