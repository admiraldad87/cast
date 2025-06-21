import { Router } from "express";
import { db } from "../db/index.js";
import { 
  catchSubmissions,
  insertCatchSubmissionSchema,
  users,
  creeks
} from "../../db/schema.js";
import { eq, desc, asc, and, sql } from "drizzle-orm";

const router = Router();

// Get all catch submissions with pagination and filtering
router.get("/", async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 12;
    const species = req.query.species as string;
    const creek = req.query.creek as string;
    const verified = req.query.verified as string;
    const offset = (page - 1) * limit;

    let whereConditions = [];

    if (species) {
      whereConditions.push(eq(catchSubmissions.species, species));
    }

    if (creek) {
      whereConditions.push(eq(catchSubmissions.creekId, parseInt(creek)));
    }

    if (verified === 'true') {
      whereConditions.push(eq(catchSubmissions.isVerified, true));
    } else if (verified === 'false') {
      whereConditions.push(eq(catchSubmissions.isVerified, false));
    }

    const catches = await db
      .select({
        id: catchSubmissions.id,
        species: catchSubmissions.species,
        weight: catchSubmissions.weight,
        length: catchSubmissions.length,
        imageUrl: catchSubmissions.imageUrl,
        additionalImages: catchSubmissions.additionalImages,
        description: catchSubmissions.description,
        lureUsed: catchSubmissions.lureUsed,
        technique: catchSubmissions.technique,
        weatherConditions: catchSubmissions.weatherConditions,
        waterTemperature: catchSubmissions.waterTemperature,
        coordinates: catchSubmissions.coordinates,
        isVerified: catchSubmissions.isVerified,
        verifiedAt: catchSubmissions.verifiedAt,
        bassCoinsAwarded: catchSubmissions.bassCoinsAwarded,
        createdAt: catchSubmissions.createdAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
        creek: {
          id: creeks.id,
          name: creeks.name,
          state: creeks.state,
        },
        verifiedBy: sql<{id: number, username: string}>`
          case when ${catchSubmissions.verifiedBy} is not null then
            json_build_object(
              'id', verifier.id,
              'username', verifier.username
            )
          else null end
        `.as('verifiedBy'),
      })
      .from(catchSubmissions)
      .innerJoin(users, eq(catchSubmissions.userId, users.id))
      .leftJoin(creeks, eq(catchSubmissions.creekId, creeks.id))
      .leftJoin(sql`${users} as verifier`, sql`${catchSubmissions.verifiedBy} = verifier.id`)
      .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
      .orderBy(desc(catchSubmissions.createdAt))
      .limit(limit)
      .offset(offset);

    res.json(catches);
  } catch (error) {
    console.error("Error fetching catch submissions:", error);
    res.status(500).json({ error: "Failed to fetch catch submissions" });
  }
});

// Get featured/top catches
router.get("/featured", async (req, res) => {
  try {
    const featured = await db
      .select({
        id: catchSubmissions.id,
        species: catchSubmissions.species,
        weight: catchSubmissions.weight,
        length: catchSubmissions.length,
        imageUrl: catchSubmissions.imageUrl,
        description: catchSubmissions.description,
        lureUsed: catchSubmissions.lureUsed,
        createdAt: catchSubmissions.createdAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
        creek: {
          id: creeks.id,
          name: creeks.name,
          state: creeks.state,
        },
      })
      .from(catchSubmissions)
      .innerJoin(users, eq(catchSubmissions.userId, users.id))
      .leftJoin(creeks, eq(catchSubmissions.creekId, creeks.id))
      .where(eq(catchSubmissions.isVerified, true))
      .orderBy(desc(sql`coalesce(${catchSubmissions.weight}, 0) + coalesce(${catchSubmissions.length}, 0)`))
      .limit(6);

    res.json(featured);
  } catch (error) {
    console.error("Error fetching featured catches:", error);
    res.status(500).json({ error: "Failed to fetch featured catches" });
  }
});

// Get a specific catch submission
router.get("/:catchId", async (req, res) => {
  try {
    const { catchId } = req.params;

    const [catchData] = await db
      .select({
        id: catchSubmissions.id,
        species: catchSubmissions.species,
        weight: catchSubmissions.weight,
        length: catchSubmissions.length,
        imageUrl: catchSubmissions.imageUrl,
        additionalImages: catchSubmissions.additionalImages,
        description: catchSubmissions.description,
        lureUsed: catchSubmissions.lureUsed,
        technique: catchSubmissions.technique,
        weatherConditions: catchSubmissions.weatherConditions,
        waterTemperature: catchSubmissions.waterTemperature,
        coordinates: catchSubmissions.coordinates,
        isVerified: catchSubmissions.isVerified,
        verifiedAt: catchSubmissions.verifiedAt,
        bassCoinsAwarded: catchSubmissions.bassCoinsAwarded,
        createdAt: catchSubmissions.createdAt,
        updatedAt: catchSubmissions.updatedAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
        creek: {
          id: creeks.id,
          name: creeks.name,
          state: creeks.state,
          usgsId: creeks.usgsId,
        },
        verifiedBy: sql<{id: number, username: string}>`
          case when ${catchSubmissions.verifiedBy} is not null then
            json_build_object(
              'id', verifier.id,
              'username', verifier.username
            )
          else null end
        `.as('verifiedBy'),
      })
      .from(catchSubmissions)
      .innerJoin(users, eq(catchSubmissions.userId, users.id))
      .leftJoin(creeks, eq(catchSubmissions.creekId, creeks.id))
      .leftJoin(sql`${users} as verifier`, sql`${catchSubmissions.verifiedBy} = verifier.id`)
      .where(eq(catchSubmissions.id, parseInt(catchId)));

    if (!catchData) {
      return res.status(404).json({ error: "Catch submission not found" });
    }

    res.json(catchData);
  } catch (error) {
    console.error("Error fetching catch submission:", error);
    res.status(500).json({ error: "Failed to fetch catch submission" });
  }
});

// Submit a new catch
router.post("/", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const validatedData = insertCatchSubmissionSchema.parse(req.body);

    const [newCatch] = await db
      .insert(catchSubmissions)
      .values({
        ...validatedData,
        userId: req.user.id,
      })
      .returning();

    res.json(newCatch);
  } catch (error) {
    console.error("Error creating catch submission:", error);
    res.status(500).json({ error: "Failed to submit catch" });
  }
});

// Update a catch submission
router.put("/:catchId", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { catchId } = req.params;
    const validatedData = insertCatchSubmissionSchema.parse(req.body);

    // Check if user owns this catch or is admin
    const [catchData] = await db
      .select({ userId: catchSubmissions.userId })
      .from(catchSubmissions)
      .where(eq(catchSubmissions.id, parseInt(catchId)));

    if (!catchData) {
      return res.status(404).json({ error: "Catch submission not found" });
    }

    if (catchData.userId !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: "Not authorized" });
    }

    const [updatedCatch] = await db
      .update(catchSubmissions)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(eq(catchSubmissions.id, parseInt(catchId)))
      .returning();

    res.json(updatedCatch);
  } catch (error) {
    console.error("Error updating catch submission:", error);
    res.status(500).json({ error: "Failed to update catch" });
  }
});

// Verify a catch (admin/moderator only)
router.post("/:catchId/verify", async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { catchId } = req.params;
    const { bassCoinsReward = 50 } = req.body;

    const [updatedCatch] = await db
      .update(catchSubmissions)
      .set({
        isVerified: true,
        verifiedAt: new Date(),
        verifiedBy: req.user.id,
        bassCoinsAwarded: bassCoinsReward,
        updatedAt: new Date(),
      })
      .where(eq(catchSubmissions.id, parseInt(catchId)))
      .returning();

    if (!updatedCatch) {
      return res.status(404).json({ error: "Catch submission not found" });
    }

    // TODO: Award bass coins to user
    // TODO: Send notification to user

    res.json(updatedCatch);
  } catch (error) {
    console.error("Error verifying catch:", error);
    res.status(500).json({ error: "Failed to verify catch" });
  }
});

// Get user's catch submissions
router.get("/user/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 12;
    const offset = (page - 1) * limit;

    const catches = await db
      .select({
        id: catchSubmissions.id,
        species: catchSubmissions.species,
        weight: catchSubmissions.weight,
        length: catchSubmissions.length,
        imageUrl: catchSubmissions.imageUrl,
        description: catchSubmissions.description,
        lureUsed: catchSubmissions.lureUsed,
        isVerified: catchSubmissions.isVerified,
        bassCoinsAwarded: catchSubmissions.bassCoinsAwarded,
        createdAt: catchSubmissions.createdAt,
        creek: {
          id: creeks.id,
          name: creeks.name,
          state: creeks.state,
        },
      })
      .from(catchSubmissions)
      .leftJoin(creeks, eq(catchSubmissions.creekId, creeks.id))
      .where(eq(catchSubmissions.userId, parseInt(userId)))
      .orderBy(desc(catchSubmissions.createdAt))
      .limit(limit)
      .offset(offset);

    res.json(catches);
  } catch (error) {
    console.error("Error fetching user catches:", error);
    res.status(500).json({ error: "Failed to fetch user catches" });
  }
});

// Get catch statistics
router.get("/stats/overview", async (req, res) => {
  try {
    const stats = await db
      .select({
        totalCatches: sql<number>`count(*)`,
        verifiedCatches: sql<number>`count(*) filter (where ${catchSubmissions.isVerified} = true)`,
        totalSpecies: sql<number>`count(distinct ${catchSubmissions.species})`,
        totalAnglers: sql<number>`count(distinct ${catchSubmissions.userId})`,
        avgWeight: sql<number>`avg(${catchSubmissions.weight})`,
        maxWeight: sql<number>`max(${catchSubmissions.weight})`,
        avgLength: sql<number>`avg(${catchSubmissions.length})`,
        maxLength: sql<number>`max(${catchSubmissions.length})`,
      })
      .from(catchSubmissions);

    res.json(stats[0]);
  } catch (error) {
    console.error("Error fetching catch stats:", error);
    res.status(500).json({ error: "Failed to fetch statistics" });
  }
});

export { router as catchRouter };