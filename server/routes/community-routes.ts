import { Router } from "express";
import { db } from "@db";
import { 
  communityHighlights,
  featuredContent,
  insertCommunityHighlightSchema,
  users
} from "../../db/schema.js";
import { eq, desc, asc, and, sql } from "drizzle-orm";

const router = Router();

// Get community highlights
router.get("/highlights", async (req, res) => {
  try {
    const highlights = await db
      .select({
        id: communityHighlights.id,
        title: communityHighlights.title,
        description: communityHighlights.description,
        highlightType: communityHighlights.highlightType,
        contentId: communityHighlights.contentId,
        contentType: communityHighlights.contentType,
        imageUrl: communityHighlights.imageUrl,
        position: communityHighlights.position,
        isActive: communityHighlights.isActive,
        startDate: communityHighlights.startDate,
        endDate: communityHighlights.endDate,
        createdAt: communityHighlights.createdAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(communityHighlights)
      .innerJoin(users, eq(communityHighlights.userId, users.id))
      .where(and(
        eq(communityHighlights.isApproved, true),
        eq(communityHighlights.isActive, true)
      ))
      .orderBy(asc(communityHighlights.position), desc(communityHighlights.createdAt));

    res.json(highlights);
  } catch (error) {
    console.error("Error fetching community highlights:", error);
    res.status(500).json({ error: "Failed to fetch highlights" });
  }
});

// Get featured content
router.get("/featured", async (req, res) => {
  try {
    const now = new Date();
    
    const featured = await db
      .select()
      .from(featuredContent)
      .where(and(
        eq(featuredContent.isActive, true),
        sql`(${featuredContent.startDate} IS NULL OR ${featuredContent.startDate} <= ${now})`,
        sql`(${featuredContent.endDate} IS NULL OR ${featuredContent.endDate} >= ${now})`
      ))
      .orderBy(asc(featuredContent.position), desc(featuredContent.createdAt));

    res.json(featured);
  } catch (error) {
    console.error("Error fetching featured content:", error);
    res.status(500).json({ error: "Failed to fetch featured content" });
  }
});

// Submit community highlight
router.post("/highlights", async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const validatedData = insertCommunityHighlightSchema.parse(req.body);

    const [newHighlight] = await db
      .insert(communityHighlights)
      .values({
        ...validatedData,
        userId: req.user.id,
      })
      .returning();

    res.json(newHighlight);
  } catch (error) {
    console.error("Error creating community highlight:", error);
    res.status(500).json({ error: "Failed to create highlight" });
  }
});

// Approve community highlight (admin only)
router.post("/highlights/:highlightId/approve", async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const { highlightId } = req.params;

    const [updated] = await db
      .update(communityHighlights)
      .set({
        isApproved: true,
        approvedBy: req.user.id,
        approvedAt: new Date(),
      })
      .where(eq(communityHighlights.id, parseInt(highlightId)))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: "Highlight not found" });
    }

    res.json(updated);
  } catch (error) {
    console.error("Error approving highlight:", error);
    res.status(500).json({ error: "Failed to approve highlight" });
  }
});

// Get trending topics across all content types
router.get("/trending", async (req, res) => {
  try {
    // This would aggregate trending content from forums, tutorials, catches, etc.
    // For now, return a simple response
    const trending = [
      {
        id: 1,
        title: "Bass Fishing Techniques Discussion",
        type: "forum_topic",
        activity: 150,
        category: "Discussion"
      },
      {
        id: 2,
        title: "How to Tie the Perfect Lure",
        type: "tutorial",
        activity: 89,
        category: "Tutorial"
      },
      {
        id: 3,
        title: "Record Breaking 8lb Bass!",
        type: "catch",
        activity: 234,
        category: "Catch"
      }
    ];

    res.json(trending);
  } catch (error) {
    console.error("Error fetching trending content:", error);
    res.status(500).json({ error: "Failed to fetch trending content" });
  }
});

export { router as communityRouter };