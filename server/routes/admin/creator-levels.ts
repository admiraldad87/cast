import { Router } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db } from "../../db";
import { creatorLevels, creators } from "../../../db/schema";
// Use the checkPermission middleware from the server
import { checkPermission } from "../../middleware/check-permission";
import { z } from "zod";

const router = Router();

// Define the base API path
const API_PATH = "/api/admin/creator-levels";

// Get all creator levels sorted by level_number
router.get(API_PATH, checkPermission("feature", "manage-creators"), async (req, res) => {
  try {
    const levels = await db
      .select()
      .from(creatorLevels)
      .orderBy(creatorLevels.level_number);
    
    return res.json(levels);
  } catch (error) {
    console.error("Error fetching creator levels:", error);
    return res.status(500).json({ error: "Server error", message: "Error fetching creator levels" });
  }
});

// Get a specific creator level by ID
router.get(`${API_PATH}/:id`, checkPermission("feature", "manage-creators"), async (req, res) => {
  try {
    const { id } = req.params;
    
    const [level] = await db
      .select()
      .from(creatorLevels)
      .where(eq(creatorLevels.id, parseInt(id)));
    
    if (!level) {
      return res.status(404).json({ error: "Not found", message: "Creator level not found" });
    }
    
    return res.json(level);
  } catch (error) {
    console.error("Error fetching creator level:", error);
    return res.status(500).json({ error: "Server error", message: "Error fetching creator level" });
  }
});

// Create a new creator level
router.post(API_PATH, checkPermission("feature", "manage-creators"), async (req, res) => {
  try {
    const newLevelSchema = z.object({
      level_number: z.number().int().positive(),
      name: z.string().min(1),
      required_casts: z.number().int().nonnegative(),
      required_likes: z.number().int().nonnegative(),
      required_followers: z.number().int().nonnegative(),
      required_quality_score: z.number().int().nonnegative().optional(),
      perks: z.record(z.any()),
      badge_url: z.string().optional(),
      active: z.boolean().optional()
    });

    const validatedData = newLevelSchema.parse(req.body);
    
    // Check if level number already exists
    const [existingLevel] = await db
      .select()
      .from(creatorLevels)
      .where(eq(creatorLevels.level_number, validatedData.level_number));
    
    if (existingLevel) {
      return res.status(400).json({ 
        error: "Validation error", 
        message: `Level number ${validatedData.level_number} already exists` 
      });
    }
    
    // Insert the new level
    const [newLevel] = await db
      .insert(creatorLevels)
      .values(validatedData)
      .returning();
    
    return res.status(201).json(newLevel);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation error", message: error.errors });
    }
    
    console.error("Error creating creator level:", error);
    return res.status(500).json({ error: "Server error", message: "Error creating creator level" });
  }
});

// Update an existing creator level
router.put(`${API_PATH}/:id`, checkPermission("feature", "manage-creators"), async (req, res) => {
  try {
    const { id } = req.params;
    
    const updateLevelSchema = z.object({
      level_number: z.number().int().positive().optional(),
      name: z.string().min(1).optional(),
      required_casts: z.number().int().nonnegative().optional(),
      required_likes: z.number().int().nonnegative().optional(),
      required_followers: z.number().int().nonnegative().optional(),
      required_quality_score: z.number().int().nonnegative().optional(),
      perks: z.record(z.any()).optional(),
      badge_url: z.string().optional(),
      active: z.boolean().optional()
    });

    const validatedData = updateLevelSchema.parse(req.body);
    
    // Check if level exists
    const [existingLevel] = await db
      .select()
      .from(creatorLevels)
      .where(eq(creatorLevels.id, parseInt(id)));
    
    if (!existingLevel) {
      return res.status(404).json({ error: "Not found", message: "Creator level not found" });
    }
    
    // If level_number is being updated, check it doesn't conflict
    if (validatedData.level_number && validatedData.level_number !== existingLevel.level_number) {
      const [conflictingLevel] = await db
        .select()
        .from(creatorLevels)
        .where(eq(creatorLevels.level_number, validatedData.level_number));
      
      if (conflictingLevel) {
        return res.status(400).json({ 
          error: "Validation error", 
          message: `Level number ${validatedData.level_number} already exists` 
        });
      }
    }
    
    // Update the level
    const [updatedLevel] = await db
      .update(creatorLevels)
      .set({
        ...validatedData,
        updatedAt: new Date()
      })
      .where(eq(creatorLevels.id, parseInt(id)))
      .returning();
    
    return res.json(updatedLevel);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation error", message: error.errors });
    }
    
    console.error("Error updating creator level:", error);
    return res.status(500).json({ error: "Server error", message: "Error updating creator level" });
  }
});

// Delete a creator level
router.delete(`${API_PATH}/:id`, checkPermission("feature", "manage-creators"), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if level exists
    const [existingLevel] = await db
      .select()
      .from(creatorLevels)
      .where(eq(creatorLevels.id, parseInt(id)));
    
    if (!existingLevel) {
      return res.status(404).json({ error: "Not found", message: "Creator level not found" });
    }
    
    // Check if level is in use by any creators
    const creatorsWithLevel = await db
      .select({ count: db.sql`count(*)` })
      .from(creators)
      .where(eq(creators.level_id, parseInt(id)));
    
    if (creatorsWithLevel && creatorsWithLevel.length > 0 && parseInt(String(creatorsWithLevel[0].count)) > 0) {
      return res.status(400).json({ 
        error: "Validation error", 
        message: "Cannot delete level as it is assigned to creators" 
      });
    }
    
    // Delete the level
    await db
      .delete(creatorLevels)
      .where(eq(creatorLevels.id, parseInt(id)));
    
    return res.status(204).send();
  } catch (error) {
    console.error("Error deleting creator level:", error);
    return res.status(500).json({ error: "Server error", message: "Error deleting creator level" });
  }
});

// Get all creators with a specific level
router.get(`${API_PATH}/:id/creators`, checkPermission("feature", "manage-creators"), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if level exists
    const [level] = await db
      .select()
      .from(creatorLevels)
      .where(eq(creatorLevels.id, parseInt(id)));
    
    if (!level) {
      return res.status(404).json({ error: "Not found", message: "Creator level not found" });
    }
    
    // Get all creators with this level
    const creatorsWithLevel = await db
      .select()
      .from(creators)
      .where(eq(creators.level_id, parseInt(id)));
    
    return res.json(creatorsWithLevel);
  } catch (error) {
    console.error("Error fetching creators by level:", error);
    return res.status(500).json({ error: "Server error", message: "Error fetching creators by level" });
  }
});

// Assign a level to a creator
router.post(`${API_PATH}/assign`, checkPermission("feature", "manage-creators"), async (req, res) => {
  try {
    const assignSchema = z.object({
      creatorId: z.number().int().positive(),
      levelId: z.number().int().positive()
    });

    const { creatorId, levelId } = assignSchema.parse(req.body);
    
    // Check if creator exists
    const [existingCreator] = await db
      .select()
      .from(creators)
      .where(eq(creators.id, creatorId));
    
    if (!existingCreator) {
      return res.status(404).json({ error: "Not found", message: "Creator not found" });
    }
    
    // Check if level exists
    const [existingLevel] = await db
      .select()
      .from(creatorLevels)
      .where(eq(creatorLevels.id, levelId));
    
    if (!existingLevel) {
      return res.status(404).json({ error: "Not found", message: "Creator level not found" });
    }
    
    // Update the creator's level
    const [updatedCreator] = await db
      .update(creators)
      .set({
        level_id: levelId
      })
      .where(eq(creators.id, creatorId))
      .returning();
    
    return res.json(updatedCreator);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation error", message: error.errors });
    }
    
    console.error("Error assigning level to creator:", error);
    return res.status(500).json({ error: "Server error", message: "Error assigning level to creator" });
  }
});

// Remove a level from a creator
router.post(`${API_PATH}/unassign`, checkPermission("feature", "manage-creators"), async (req, res) => {
  try {
    const unassignSchema = z.object({
      creatorId: z.number().int().positive()
    });

    const { creatorId } = unassignSchema.parse(req.body);
    
    // Check if creator exists
    const [existingCreator] = await db
      .select()
      .from(creators)
      .where(eq(creators.id, creatorId));
    
    if (!existingCreator) {
      return res.status(404).json({ error: "Not found", message: "Creator not found" });
    }
    
    // Update the creator's level to null
    const [updatedCreator] = await db
      .update(creators)
      .set({
        level_id: null
      })
      .where(eq(creators.id, creatorId))
      .returning();
    
    return res.json(updatedCreator);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation error", message: error.errors });
    }
    
    console.error("Error removing level from creator:", error);
    return res.status(500).json({ error: "Server error", message: "Error removing level from creator" });
  }
});

export default router;