import { Router } from "express";
import { db } from "../db/index.js";
import { 
  achievements,
  achievementCategories,
  userAchievements,
  milestones,
  userMilestones,
  insertAchievementSchema,
  insertMilestoneSchema,
  users
} from "../../db/schema.js";
import { eq, desc, asc, and, sql } from "drizzle-orm";

const router = Router();

// Get all achievements with categories
router.get("/", async (req, res) => {
  try {
    const userId = req.user?.id;

    const achievementList = await db
      .select({
        id: achievements.id,
        name: achievements.name,
        description: achievements.description,
        iconUrl: achievements.iconUrl,
        badgeUrl: achievements.badgeUrl,
        criteria: achievements.criteria,
        bassCoinsReward: achievements.bassCoinsReward,
        isSecret: achievements.isSecret,
        rarity: achievements.rarity,
        createdAt: achievements.createdAt,
        category: {
          id: achievementCategories.id,
          name: achievementCategories.name,
          description: achievementCategories.description,
          iconUrl: achievementCategories.iconUrl,
          color: achievementCategories.color,
        },
        userProgress: userId ? sql<{
          id: number,
          progress: any,
          isCompleted: boolean,
          completedAt: Date | null
        }>`
          json_build_object(
            'id', user_achievement.id,
            'progress', user_achievement.progress,
            'isCompleted', user_achievement.is_completed,
            'completedAt', user_achievement.completed_at
          )
        ` : sql<null>`null`,
      })
      .from(achievements)
      .innerJoin(achievementCategories, eq(achievements.categoryId, achievementCategories.id))
      .leftJoin(
        sql`${userAchievements} as user_achievement`,
        userId ? sql`${achievements.id} = user_achievement.achievement_id AND user_achievement.user_id = ${userId}` : sql`false`
      )
      .where(userId ? undefined : eq(achievements.isSecret, false))
      .orderBy(asc(achievementCategories.name), asc(achievements.name));

    res.json(achievementList);
  } catch (error) {
    console.error("Error fetching achievements:", error);
    res.status(500).json({ error: "Failed to fetch achievements" });
  }
});

// Get achievement categories
router.get("/categories", async (req, res) => {
  try {
    const categories = await db
      .select({
        id: achievementCategories.id,
        name: achievementCategories.name,
        description: achievementCategories.description,
        iconUrl: achievementCategories.iconUrl,
        color: achievementCategories.color,
        createdAt: achievementCategories.createdAt,
        achievementCount: sql<number>`count(${achievements.id})`.as('achievementCount'),
      })
      .from(achievementCategories)
      .leftJoin(achievements, eq(achievementCategories.id, achievements.categoryId))
      .groupBy(achievementCategories.id)
      .orderBy(asc(achievementCategories.name));

    res.json(categories);
  } catch (error) {
    console.error("Error fetching achievement categories:", error);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// Get user's achievements
router.get("/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const showAll = req.query.showAll === 'true';

    let whereConditions = [eq(userAchievements.userId, parseInt(userId))];
    
    if (!showAll) {
      whereConditions.push(eq(userAchievements.isCompleted, true));
    }

    const userAchievementList = await db
      .select({
        id: userAchievements.id,
        progress: userAchievements.progress,
        isCompleted: userAchievements.isCompleted,
        completedAt: userAchievements.completedAt,
        createdAt: userAchievements.createdAt,
        achievement: {
          id: achievements.id,
          name: achievements.name,
          description: achievements.description,
          iconUrl: achievements.iconUrl,
          badgeUrl: achievements.badgeUrl,
          criteria: achievements.criteria,
          bassCoinsReward: achievements.bassCoinsReward,
          rarity: achievements.rarity,
          category: {
            id: achievementCategories.id,
            name: achievementCategories.name,
            color: achievementCategories.color,
          },
        },
      })
      .from(userAchievements)
      .innerJoin(achievements, eq(userAchievements.achievementId, achievements.id))
      .innerJoin(achievementCategories, eq(achievements.categoryId, achievementCategories.id))
      .where(and(...whereConditions))
      .orderBy(desc(userAchievements.completedAt), desc(userAchievements.createdAt));

    res.json(userAchievementList);
  } catch (error) {
    console.error("Error fetching user achievements:", error);
    res.status(500).json({ error: "Failed to fetch user achievements" });
  }
});

// Get milestones
router.get("/milestones", async (req, res) => {
  try {
    const userId = req.user?.id;

    const milestoneList = await db
      .select({
        id: milestones.id,
        name: milestones.name,
        description: milestones.description,
        iconUrl: milestones.iconUrl,
        category: milestones.category,
        type: milestones.type,
        targetValue: milestones.targetValue,
        metric: milestones.metric,
        bassCoinsReward: milestones.bassCoinsReward,
        isRepeatable: milestones.isRepeatable,
        createdAt: milestones.createdAt,
        userProgress: userId ? sql<{
          id: number,
          currentValue: number,
          isCompleted: boolean,
          completedAt: Date | null,
          timesCompleted: number
        }>`
          json_build_object(
            'id', user_milestone.id,
            'currentValue', coalesce(user_milestone.current_value, 0),
            'isCompleted', coalesce(user_milestone.is_completed, false),
            'completedAt', user_milestone.completed_at,
            'timesCompleted', coalesce(user_milestone.times_completed, 0)
          )
        ` : sql<null>`null`,
      })
      .from(milestones)
      .leftJoin(
        sql`${userMilestones} as user_milestone`,
        userId ? sql`${milestones.id} = user_milestone.milestone_id AND user_milestone.user_id = ${userId}` : sql`false`
      )
      .orderBy(asc(milestones.category), asc(milestones.targetValue));

    res.json(milestoneList);
  } catch (error) {
    console.error("Error fetching milestones:", error);
    res.status(500).json({ error: "Failed to fetch milestones" });
  }
});

// Get user's milestones
router.get("/milestones/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const completed = req.query.completed === 'true';

    let whereConditions = [eq(userMilestones.userId, parseInt(userId))];
    
    if (completed) {
      whereConditions.push(eq(userMilestones.isCompleted, true));
    }

    const userMilestoneList = await db
      .select({
        id: userMilestones.id,
        currentValue: userMilestones.currentValue,
        isCompleted: userMilestones.isCompleted,
        completedAt: userMilestones.completedAt,
        timesCompleted: userMilestones.timesCompleted,
        createdAt: userMilestones.createdAt,
        updatedAt: userMilestones.updatedAt,
        milestone: {
          id: milestones.id,
          name: milestones.name,
          description: milestones.description,
          iconUrl: milestones.iconUrl,
          category: milestones.category,
          type: milestones.type,
          targetValue: milestones.targetValue,
          metric: milestones.metric,
          bassCoinsReward: milestones.bassCoinsReward,
          isRepeatable: milestones.isRepeatable,
        },
      })
      .from(userMilestones)
      .innerJoin(milestones, eq(userMilestones.milestoneId, milestones.id))
      .where(and(...whereConditions))
      .orderBy(desc(userMilestones.completedAt), desc(userMilestones.updatedAt));

    res.json(userMilestoneList);
  } catch (error) {
    console.error("Error fetching user milestones:", error);
    res.status(500).json({ error: "Failed to fetch user milestones" });
  }
});

// Create achievement (admin only)
router.post("/", async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const validatedData = insertAchievementSchema.parse(req.body);

    const [newAchievement] = await db
      .insert(achievements)
      .values(validatedData)
      .returning();

    res.json(newAchievement);
  } catch (error) {
    console.error("Error creating achievement:", error);
    res.status(500).json({ error: "Failed to create achievement" });
  }
});

// Create milestone (admin only)
router.post("/milestones", async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const validatedData = insertMilestoneSchema.parse(req.body);

    const [newMilestone] = await db
      .insert(milestones)
      .values(validatedData)
      .returning();

    res.json(newMilestone);
  } catch (error) {
    console.error("Error creating milestone:", error);
    res.status(500).json({ error: "Failed to create milestone" });
  }
});

// Update user achievement progress (system use)
router.post("/user/:userId/progress", async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { userId } = req.params;
    const { achievementId, progress, isCompleted } = req.body;

    // Check if user achievement exists
    const [existingUserAchievement] = await db
      .select()
      .from(userAchievements)
      .where(and(
        eq(userAchievements.userId, parseInt(userId)),
        eq(userAchievements.achievementId, achievementId)
      ));

    if (existingUserAchievement) {
      // Update existing
      const [updated] = await db
        .update(userAchievements)
        .set({
          progress,
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
        })
        .where(eq(userAchievements.id, existingUserAchievement.id))
        .returning();

      res.json(updated);
    } else {
      // Create new
      const [created] = await db
        .insert(userAchievements)
        .values({
          userId: parseInt(userId),
          achievementId,
          progress,
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
        })
        .returning();

      res.json(created);
    }
  } catch (error) {
    console.error("Error updating user achievement progress:", error);
    res.status(500).json({ error: "Failed to update progress" });
  }
});

// Update user milestone progress (system use)
router.post("/milestones/user/:userId/progress", async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { userId } = req.params;
    const { milestoneId, currentValue } = req.body;

    // Get milestone details
    const [milestone] = await db
      .select()
      .from(milestones)
      .where(eq(milestones.id, milestoneId));

    if (!milestone) {
      return res.status(404).json({ error: "Milestone not found" });
    }

    const isCompleted = currentValue >= milestone.targetValue;

    // Check if user milestone exists
    const [existingUserMilestone] = await db
      .select()
      .from(userMilestones)
      .where(and(
        eq(userMilestones.userId, parseInt(userId)),
        eq(userMilestones.milestoneId, milestoneId)
      ));

    if (existingUserMilestone) {
      // Update existing
      const updateData: any = {
        currentValue,
        updatedAt: new Date(),
      };

      if (isCompleted && !existingUserMilestone.isCompleted) {
        updateData.isCompleted = true;
        updateData.completedAt = new Date();
        updateData.timesCompleted = existingUserMilestone.timesCompleted + 1;
      } else if (isCompleted && milestone.isRepeatable) {
        updateData.timesCompleted = existingUserMilestone.timesCompleted + 1;
        updateData.completedAt = new Date();
      }

      const [updated] = await db
        .update(userMilestones)
        .set(updateData)
        .where(eq(userMilestones.id, existingUserMilestone.id))
        .returning();

      res.json(updated);
    } else {
      // Create new
      const [created] = await db
        .insert(userMilestones)
        .values({
          userId: parseInt(userId),
          milestoneId,
          currentValue,
          isCompleted,
          completedAt: isCompleted ? new Date() : null,
          timesCompleted: isCompleted ? 1 : 0,
        })
        .returning();

      res.json(created);
    }
  } catch (error) {
    console.error("Error updating user milestone progress:", error);
    res.status(500).json({ error: "Failed to update progress" });
  }
});

// Get leaderboard for achievements
router.get("/leaderboard", async (req, res) => {
  try {
    const leaderboard = await db
      .select({
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
        totalAchievements: sql<number>`count(*)`,
        completedAchievements: sql<number>`count(*) filter (where ${userAchievements.isCompleted} = true)`,
        totalBassCoins: sql<number>`sum(case when ${userAchievements.isCompleted} then ${achievements.bassCoinsReward} else 0 end)`,
        lastAchievement: sql<Date>`max(${userAchievements.completedAt})`,
      })
      .from(userAchievements)
      .innerJoin(users, eq(userAchievements.userId, users.id))
      .innerJoin(achievements, eq(userAchievements.achievementId, achievements.id))
      .groupBy(users.id)
      .orderBy(desc(sql<number>`count(*) filter (where ${userAchievements.isCompleted} = true)`))
      .limit(50);

    res.json(leaderboard);
  } catch (error) {
    console.error("Error fetching achievement leaderboard:", error);
    res.status(500).json({ error: "Failed to fetch leaderboard" });
  }
});

export { router as achievementRouter };