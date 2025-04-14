import express from 'express';
import { db } from '@db';
import { checkPermission } from '../middleware/check-permission';
import { eq, and, desc, asc } from 'drizzle-orm';
import { z } from 'zod';
import { tutorials, tutorialSteps, userTutorialProgress } from '@db/schema';

const router = express.Router();

// Get tutorial status for a specific tutorial
router.get('/api/tutorials/status', async (req, res) => {
  try {
    const tutorialId = req.query.tutorialId ? Number(req.query.tutorialId) : 1; // Default to onboarding tutorial
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Use raw SQL query to handle column name capitalization issues
    const { rows } = await db.execute(`
      SELECT * FROM "user_tutorial_progress" 
      WHERE "user_id" = ${userId} AND "tutorial_id" = ${tutorialId}
    `);
    
    const progress = rows.length > 0 ? rows[0] : null;
    
    // Find tutorial details
    const tutorial = await db.query.tutorials.findFirst({
      where: eq(tutorials.id, tutorialId),
      with: {
        steps: {
          orderBy: asc(tutorialSteps.stepOrder),
        }
      }
    });
    
    if (!tutorial) {
      return res.status(404).json({ error: 'Tutorial not found' });
    }
    
    const completed = progress?.completed || false;
    const skipped = progress?.skipped || false;
    const currentStep = progress?.currentStep || 0;
    
    // Determine if we should show the tutorial
    // Logic: Show if not completed and not skipped
    const showTutorial = !completed && !skipped;
    
    res.json({
      tutorialId,
      title: tutorial.title,
      description: tutorial.description,
      totalSteps: tutorial.steps.length,
      completed,
      skipped,
      currentStep,
      showTutorial,
    });
  } catch (error) {
    console.error('Error getting tutorial status:', error);
    res.status(500).json({ error: 'Failed to get tutorial status' });
  }
});

// Mark tutorial as completed
router.post('/api/tutorials/complete', async (req, res) => {
  try {
    const { tutorialId = 1 } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Use raw SQL to check if there's existing progress
    const { rows } = await db.execute(`
      SELECT * FROM "user_tutorial_progress" 
      WHERE "user_id" = ${userId} AND "tutorial_id" = ${tutorialId}
    `);
    
    const existingProgress = rows.length > 0 ? rows[0] : null;
    
    if (existingProgress) {
      // Update existing record with raw SQL
      const now = new Date().toISOString();
      await db.execute(`
        UPDATE "user_tutorial_progress" 
        SET "completed" = true, "skipped" = false, "completed_at" = '${now}'
        WHERE "id" = ${existingProgress.id}
      `);
    } else {
      // Create new record with raw SQL
      const now = new Date().toISOString();
      await db.execute(`
        INSERT INTO "user_tutorial_progress" 
        ("user_id", "tutorial_id", "completed", "skipped", "current_step", "completed_at")
        VALUES (${userId}, ${tutorialId}, true, false, 0, '${now}')
      `);
    }
    
    // Award BassCoins for completing tutorial
    // This is a simplified version - you'd typically handle this in a transaction
    try {
      // Import the bassCoins types/functions
      const { awardBassCoins } = require('../utils/bass-coins');
      await awardBassCoins(userId, 'tutorial_completion', 50, `Completed tutorial: ${tutorialId}`);
    } catch (coinError) {
      console.error('Error awarding BassCoins for tutorial completion:', coinError);
      // Continue even if BassCoins award fails
    }
    
    res.json({ success: true, message: 'Tutorial marked as completed' });
  } catch (error) {
    console.error('Error completing tutorial:', error);
    res.status(500).json({ error: 'Failed to complete tutorial' });
  }
});

// Mark tutorial as skipped
router.post('/api/tutorials/skip', async (req, res) => {
  try {
    const { tutorialId = 1 } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Use raw SQL to check if there's existing progress
    const { rows } = await db.execute(`
      SELECT * FROM "user_tutorial_progress" 
      WHERE "user_id" = ${userId} AND "tutorial_id" = ${tutorialId}
    `);
    
    const existingProgress = rows.length > 0 ? rows[0] : null;
    
    if (existingProgress) {
      // Update existing record with raw SQL
      const now = new Date().toISOString();
      await db.execute(`
        UPDATE "user_tutorial_progress" 
        SET "skipped" = true, "skipped_at" = '${now}'
        WHERE "id" = ${existingProgress.id}
      `);
    } else {
      // Create new record with raw SQL
      const now = new Date().toISOString();
      await db.execute(`
        INSERT INTO "user_tutorial_progress" 
        ("user_id", "tutorial_id", "completed", "skipped", "current_step", "skipped_at")
        VALUES (${userId}, ${tutorialId}, false, true, 0, '${now}')
      `);
    }
    
    res.json({ success: true, message: 'Tutorial marked as skipped' });
  } catch (error) {
    console.error('Error skipping tutorial:', error);
    res.status(500).json({ error: 'Failed to skip tutorial' });
  }
});

// Update current tutorial step
router.post('/api/tutorials/update-step', async (req, res) => {
  try {
    const { tutorialId = 1, step } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    if (step === undefined) {
      return res.status(400).json({ error: 'Step is required' });
    }
    
    // Use raw SQL to check if there's existing progress
    const { rows } = await db.execute(`
      SELECT * FROM "user_tutorial_progress" 
      WHERE "user_id" = ${userId} AND "tutorial_id" = ${tutorialId}
    `);
    
    const existingProgress = rows.length > 0 ? rows[0] : null;
    
    if (existingProgress) {
      // Update existing record with raw SQL
      const now = new Date().toISOString();
      await db.execute(`
        UPDATE "user_tutorial_progress" 
        SET "current_step" = ${step}, "updated_at" = '${now}'
        WHERE "id" = ${existingProgress.id}
      `);
    } else {
      // Create new record with raw SQL
      const now = new Date().toISOString();
      await db.execute(`
        INSERT INTO "user_tutorial_progress" 
        ("user_id", "tutorial_id", "completed", "skipped", "current_step", "updated_at")
        VALUES (${userId}, ${tutorialId}, false, false, ${step}, '${now}')
      `);
    }
    
    res.json({ success: true, message: 'Tutorial step updated' });
  } catch (error) {
    console.error('Error updating tutorial step:', error);
    res.status(500).json({ error: 'Failed to update tutorial step' });
  }
});

// Reset tutorial progress (mainly for admins to test)
router.post('/api/tutorials/reset', async (req, res) => {
  try {
    const { tutorialId = 1 } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Delete any existing progress
    await db.execute(`
      DELETE FROM "user_tutorial_progress"
      WHERE "user_id" = ${userId} AND "tutorial_id" = ${tutorialId}
    `);
    
    res.json({ success: true, message: 'Tutorial progress reset successfully' });
  } catch (error) {
    console.error('Error resetting tutorial progress:', error);
    res.status(500).json({ error: 'Failed to reset tutorial progress' });
  }
});

// Get all tutorials (for admin management)
router.get('/api/tutorials/list', async (req, res) => {
  try {
    // Check if user is admin (optional, depending on your permissions system)
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin permission required' });
    }
    
    // Fetch all tutorials
    const tutorialsResult = await db.query.tutorials.findMany({
      orderBy: asc(tutorials.id),
    });
    
    res.json(tutorialsResult);
  } catch (error) {
    console.error('Error fetching tutorials list:', error);
    res.status(500).json({ error: 'Failed to fetch tutorials' });
  }
});

export default router;