import { Router } from "express";
import { db } from "../db/index.js";
import { 
  userTutorials, 
  tutorialSteps,
  tutorialLikes,
  insertUserTutorialSchema,
  insertTutorialStepSchema,
  users
} from "../../db/schema.js";
import { eq, desc, asc, and, sql, like } from "drizzle-orm";

const router = Router();

// Get all published tutorials with pagination and filtering
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 12;
    const category = req.query.category as string;
    const difficulty = req.query.difficulty as string;
    const search = req.query.search as string;
    const offset = (page - 1) * limit;

    let whereConditions = [eq(userTutorials.isPublished, true)];

    if (category) {
      whereConditions.push(eq(userTutorials.category, category));
    }

    if (difficulty) {
      whereConditions.push(eq(userTutorials.difficulty, difficulty));
    }

    if (search) {
      whereConditions.push(
        sql`(${userTutorials.title} ILIKE ${'%' + search + '%'} OR ${userTutorials.description} ILIKE ${'%' + search + '%'})`
      );
    }

    const tutorials = await db
      .select({
        id: userTutorials.id,
        title: userTutorials.title,
        description: userTutorials.description,
        thumbnailUrl: userTutorials.thumbnailUrl,
        category: userTutorials.category,
        difficulty: userTutorials.difficulty,
        estimatedTime: userTutorials.estimatedTime,
        isFeatured: userTutorials.isFeatured,
        viewCount: userTutorials.viewCount,
        likeCount: userTutorials.likeCount,
        createdAt: userTutorials.createdAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
        stepCount: sql<number>`count(${tutorialSteps.id})`.as('stepCount'),
      })
      .from(userTutorials)
      .innerJoin(users, eq(userTutorials.userId, users.id))
      .leftJoin(tutorialSteps, eq(userTutorials.id, tutorialSteps.tutorialId))
      .where(and(...whereConditions))
      .groupBy(userTutorials.id, users.id)
      .orderBy(desc(userTutorials.isFeatured), desc(userTutorials.createdAt))
      .limit(limit)
      .offset(offset);

    res.json(tutorials);
  } catch (error) {
    console.error("Error fetching tutorials:", error);
    res.status(500).json({ error: "Failed to fetch tutorials" });
  }
});

// Get tutorial categories
router.get("/categories", async (req, res) => {
  try {
    const categories = await db
      .select({
        category: userTutorials.category,
        count: sql<number>`count(*)`.as('count'),
      })
      .from(userTutorials)
      .where(eq(userTutorials.isPublished, true))
      .groupBy(userTutorials.category)
      .orderBy(desc(sql<number>`count(*)`));

    res.json(categories);
  } catch (error) {
    console.error("Error fetching tutorial categories:", error);
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// Get featured tutorials
router.get("/featured", async (req, res) => {
  try {
    const featured = await db
      .select({
        id: userTutorials.id,
        title: userTutorials.title,
        description: userTutorials.description,
        thumbnailUrl: userTutorials.thumbnailUrl,
        category: userTutorials.category,
        difficulty: userTutorials.difficulty,
        estimatedTime: userTutorials.estimatedTime,
        viewCount: userTutorials.viewCount,
        likeCount: userTutorials.likeCount,
        createdAt: userTutorials.createdAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(userTutorials)
      .innerJoin(users, eq(userTutorials.userId, users.id))
      .where(and(
        eq(userTutorials.isPublished, true),
        eq(userTutorials.isFeatured, true)
      ))
      .orderBy(desc(userTutorials.createdAt))
      .limit(6);

    res.json(featured);
  } catch (error) {
    console.error("Error fetching featured tutorials:", error);
    res.status(500).json({ error: "Failed to fetch featured tutorials" });
  }
});

// Get latest tutorials
router.get("/latest", async (req, res) => {
  try {
    const latest = await db
      .select({
        id: userTutorials.id,
        title: userTutorials.title,
        description: userTutorials.description,
        thumbnailUrl: userTutorials.thumbnailUrl,
        category: userTutorials.category,
        difficulty: userTutorials.difficulty,
        estimatedTime: userTutorials.estimatedTime,
        viewCount: userTutorials.viewCount,
        likeCount: userTutorials.likeCount,
        createdAt: userTutorials.createdAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(userTutorials)
      .innerJoin(users, eq(userTutorials.userId, users.id))
      .where(eq(userTutorials.isPublished, true))
      .orderBy(desc(userTutorials.createdAt))
      .limit(6);

    res.json(latest);
  } catch (error) {
    console.error("Error fetching latest tutorials:", error);
    res.status(500).json({ error: "Failed to fetch latest tutorials" });
  }
});

// Get a specific tutorial with steps
router.get("/:tutorialId", async (req, res) => {
  try {
    const { tutorialId } = req.params;
    const userId = req.user?.id;

    // Get tutorial details
    const [tutorial] = await db
      .select({
        id: userTutorials.id,
        title: userTutorials.title,
        description: userTutorials.description,
        content: userTutorials.content,
        thumbnailUrl: userTutorials.thumbnailUrl,
        category: userTutorials.category,
        difficulty: userTutorials.difficulty,
        estimatedTime: userTutorials.estimatedTime,
        isPublished: userTutorials.isPublished,
        isFeatured: userTutorials.isFeatured,
        viewCount: userTutorials.viewCount,
        likeCount: userTutorials.likeCount,
        createdAt: userTutorials.createdAt,
        updatedAt: userTutorials.updatedAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
        isLiked: userId ? sql<boolean>`exists(
          select 1 from ${tutorialLikes} 
          where ${tutorialLikes.tutorialId} = ${userTutorials.id} 
          and ${tutorialLikes.userId} = ${userId}
        )` : sql<boolean>`false`,
      })
      .from(userTutorials)
      .innerJoin(users, eq(userTutorials.userId, users.id))
      .where(eq(userTutorials.id, parseInt(tutorialId)));

    if (!tutorial) {
      return res.status(404).json({ error: "Tutorial not found" });
    }

    // Check if user can access this tutorial
    if (!tutorial.isPublished && tutorial.user.id !== userId && !req.user?.isAdmin) {
      return res.status(403).json({ error: "Tutorial not accessible" });
    }

    // Get tutorial steps
    const steps = await db
      .select()
      .from(tutorialSteps)
      .where(eq(tutorialSteps.tutorialId, parseInt(tutorialId)))
      .orderBy(asc(tutorialSteps.order));

    // Increment view count if this is a published tutorial
    if (tutorial.isPublished) {
      await db
        .update(userTutorials)
        .set({ viewCount: sql`${userTutorials.viewCount} + 1` })
        .where(eq(userTutorials.id, parseInt(tutorialId)));
    }

    res.json({
      ...tutorial,
      steps,
    });
  } catch (error) {
    console.error("Error fetching tutorial:", error);
    res.status(500).json({ error: "Failed to fetch tutorial" });
  }
});

// Create a new tutorial
router.post("/", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const validatedData = insertUserTutorialSchema.parse(req.body);

    const [newTutorial] = await db
      .insert(userTutorials)
      .values({
        ...validatedData,
        userId: req.user.id,
      })
      .returning();

    res.json(newTutorial);
  } catch (error) {
    console.error("Error creating tutorial:", error);
    res.status(500).json({ error: "Failed to create tutorial" });
  }
});

// Update a tutorial
router.put("/:tutorialId", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { tutorialId } = req.params;
    const validatedData = insertUserTutorialSchema.parse(req.body);

    // Check if user owns this tutorial or is admin
    const [tutorial] = await db
      .select({ userId: userTutorials.userId })
      .from(userTutorials)
      .where(eq(userTutorials.id, parseInt(tutorialId)));

    if (!tutorial) {
      return res.status(404).json({ error: "Tutorial not found" });
    }

    if (tutorial.userId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const [updatedTutorial] = await db
      .update(userTutorials)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(eq(userTutorials.id, parseInt(tutorialId)))
      .returning();

    res.json(updatedTutorial);
  } catch (error) {
    console.error("Error updating tutorial:", error);
    res.status(500).json({ error: "Failed to update tutorial" });
  }
});

// Add/update tutorial steps
router.post("/:tutorialId/steps", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { tutorialId } = req.params;
    const steps = req.body.steps; // Array of step objects

    // Check if user owns this tutorial
    const [tutorial] = await db
      .select({ userId: userTutorials.userId })
      .from(userTutorials)
      .where(eq(userTutorials.id, parseInt(tutorialId)));

    if (!tutorial) {
      return res.status(404).json({ error: "Tutorial not found" });
    }

    if (tutorial.userId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    // Delete existing steps
    await db
      .delete(tutorialSteps)
      .where(eq(tutorialSteps.tutorialId, parseInt(tutorialId)));

    // Insert new steps
    if (steps && steps.length > 0) {
      const stepData = steps.map((step: any, index: number) => ({
        tutorialId: parseInt(tutorialId),
        title: step.title,
        content: step.content,
        imageUrl: step.imageUrl,
        videoUrl: step.videoUrl,
        order: index + 1,
      }));

      await db.insert(tutorialSteps).values(stepData);
    }

    res.json({ message: "Steps updated successfully" });
  } catch (error) {
    console.error("Error updating tutorial steps:", error);
    res.status(500).json({ error: "Failed to update steps" });
  }
});

// Like/unlike a tutorial
router.post("/:tutorialId/like", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { tutorialId } = req.params;
    const userId = req.user.id;

    // Check if already liked
    const [existingLike] = await db
      .select()
      .from(tutorialLikes)
      .where(and(
        eq(tutorialLikes.tutorialId, parseInt(tutorialId)),
        eq(tutorialLikes.userId, userId)
      ));

    if (existingLike) {
      // Unlike
      await db
        .delete(tutorialLikes)
        .where(and(
          eq(tutorialLikes.tutorialId, parseInt(tutorialId)),
          eq(tutorialLikes.userId, userId)
        ));

      await db
        .update(userTutorials)
        .set({ likeCount: sql`${userTutorials.likeCount} - 1` })
        .where(eq(userTutorials.id, parseInt(tutorialId)));

      res.json({ liked: false });
    } else {
      // Like
      await db
        .insert(tutorialLikes)
        .values({
          tutorialId: parseInt(tutorialId),
          userId,
        });

      await db
        .update(userTutorials)
        .set({ likeCount: sql`${userTutorials.likeCount} + 1` })
        .where(eq(userTutorials.id, parseInt(tutorialId)));

      res.json({ liked: true });
    }
  } catch (error) {
    console.error("Error toggling tutorial like:", error);
    res.status(500).json({ error: "Failed to toggle like" });
  }
});

// Get user's tutorials
router.get("/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const requesterId = req.user?.id;
    const isAdmin = req.user?.isAdmin;

    // Determine what tutorials to show
    let whereConditions = [eq(userTutorials.userId, parseInt(userId))];
    
    // Only show published tutorials unless it's the owner or admin
    if (parseInt(userId) !== requesterId && !isAdmin) {
      whereConditions.push(eq(userTutorials.isPublished, true));
    }

    const tutorials = await db
      .select({
        id: userTutorials.id,
        title: userTutorials.title,
        description: userTutorials.description,
        thumbnailUrl: userTutorials.thumbnailUrl,
        category: userTutorials.category,
        difficulty: userTutorials.difficulty,
        estimatedTime: userTutorials.estimatedTime,
        isPublished: userTutorials.isPublished,
        isFeatured: userTutorials.isFeatured,
        viewCount: userTutorials.viewCount,
        likeCount: userTutorials.likeCount,
        createdAt: userTutorials.createdAt,
        updatedAt: userTutorials.updatedAt,
      })
      .from(userTutorials)
      .where(and(...whereConditions))
      .orderBy(desc(userTutorials.createdAt));

    res.json(tutorials);
  } catch (error) {
    console.error("Error fetching user tutorials:", error);
    res.status(500).json({ error: "Failed to fetch tutorials" });
  }
});

export { router as tutorialRouter };