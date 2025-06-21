import { Router } from "express";
import { db } from "@/db";
import { catchSubmissions } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

const router = Router();

// Get all catch submissions
router.get("/", async (req, res) => {
  try {
    const submissions = await db
      .select({
        id: catchSubmissions.id,
        species: catchSubmissions.species,
        weight: catchSubmissions.weight,
        length: catchSubmissions.length,
        imageUrl: catchSubmissions.imageUrl,
        description: catchSubmissions.description,
        lureUsed: catchSubmissions.lureUsed,
        technique: catchSubmissions.technique,
        weatherConditions: catchSubmissions.weatherConditions,
        waterTemperature: catchSubmissions.waterTemperature,
        isVerified: catchSubmissions.isVerified,
        bassCoinssAwarded: catchSubmissions.bassCoinssAwarded,
        createdAt: catchSubmissions.createdAt,
        user: {
          id: catchSubmissions.userId,
          username: "admin", // Will be joined properly later
          avatarUrl: "/uploads/9b86a7a9a924bb711d7dfcb2b4c07e57.jpg"
        }
      })
      .from(catchSubmissions)
      .orderBy(desc(catchSubmissions.createdAt));

    res.json(submissions);
  } catch (error) {
    console.error("Error fetching catch submissions:", error);
    res.status(500).json({ error: "Failed to fetch catch submissions" });
  }
});

// Get single catch submission
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [submission] = await db
      .select()
      .from(catchSubmissions)
      .where(eq(catchSubmissions.id, parseInt(id)));

    if (!submission) {
      return res.status(404).json({ error: "Catch submission not found" });
    }

    res.json(submission);
  } catch (error) {
    console.error("Error fetching catch submission:", error);
    res.status(500).json({ error: "Failed to fetch catch submission" });
  }
});

export { router as catchSubmissionRouter };