import express from 'express';
import { db } from '@db';
import { checkPermission } from '../middleware/check-permission';
import { eq, and, desc, asc } from 'drizzle-orm';
import { z } from 'zod';
import { tutorials, tutorialSteps, userTutorialProgress } from '@db/schema';

const router = express.Router();

// Get tutorial status for a specific tutorial
router.get('/api/tutorials/status', checkPermission('individual', 'view-tutorials'), async (req, res) => {
  try {
    const tutorialId = req.query.tutorialId ? Number(req.query.tutorialId) : 1; // Default to onboarding tutorial
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Check if user has completed this tutorial
    const progress = await db.query.userTutorialProgress.findFirst({
      where: and(
        eq(userTutorialProgress.userId, userId),
        eq(userTutorialProgress.tutorialId, tutorialId)
      )
    });
    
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
router.post('/api/tutorials/complete', checkPermission('individual', 'interact-tutorials'), async (req, res) => {
  try {
    const { tutorialId = 1 } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Check if there's existing progress
    const existingProgress = await db.query.userTutorialProgress.findFirst({
      where: and(
        eq(userTutorialProgress.userId, userId),
        eq(userTutorialProgress.tutorialId, tutorialId)
      )
    });
    
    if (existingProgress) {
      // Update existing record
      await db.update(userTutorialProgress)
        .set({
          completed: true,
          skipped: false,
          completedAt: new Date(),
        })
        .where(eq(userTutorialProgress.id, existingProgress.id));
    } else {
      // Create new record
      await db.insert(userTutorialProgress).values({
        userId,
        tutorialId,
        completed: true,
        skipped: false,
        currentStep: 0,
        completedAt: new Date(),
      });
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
router.post('/api/tutorials/skip', checkPermission('individual', 'interact-tutorials'), async (req, res) => {
  try {
    const { tutorialId = 1 } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Check if there's existing progress
    const existingProgress = await db.query.userTutorialProgress.findFirst({
      where: and(
        eq(userTutorialProgress.userId, userId),
        eq(userTutorialProgress.tutorialId, tutorialId)
      )
    });
    
    if (existingProgress) {
      // Update existing record
      await db.update(userTutorialProgress)
        .set({
          skipped: true,
          skippedAt: new Date(),
        })
        .where(eq(userTutorialProgress.id, existingProgress.id));
    } else {
      // Create new record
      await db.insert(userTutorialProgress).values({
        userId,
        tutorialId,
        completed: false,
        skipped: true,
        currentStep: 0,
        skippedAt: new Date(),
      });
    }
    
    res.json({ success: true, message: 'Tutorial marked as skipped' });
  } catch (error) {
    console.error('Error skipping tutorial:', error);
    res.status(500).json({ error: 'Failed to skip tutorial' });
  }
});

// Update current tutorial step
router.post('/api/tutorials/update-step', checkPermission('individual', 'interact-tutorials'), async (req, res) => {
  try {
    const { tutorialId = 1, step } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    if (step === undefined) {
      return res.status(400).json({ error: 'Step is required' });
    }
    
    // Check if there's existing progress
    const existingProgress = await db.query.userTutorialProgress.findFirst({
      where: and(
        eq(userTutorialProgress.userId, userId),
        eq(userTutorialProgress.tutorialId, tutorialId)
      )
    });
    
    if (existingProgress) {
      // Update existing record
      await db.update(userTutorialProgress)
        .set({
          currentStep: step,
          updatedAt: new Date(),
        })
        .where(eq(userTutorialProgress.id, existingProgress.id));
    } else {
      // Create new record
      await db.insert(userTutorialProgress).values({
        userId,
        tutorialId,
        completed: false,
        skipped: false,
        currentStep: step,
        updatedAt: new Date(),
      });
    }
    
    res.json({ success: true, message: 'Tutorial step updated' });
  } catch (error) {
    console.error('Error updating tutorial step:', error);
    res.status(500).json({ error: 'Failed to update tutorial step' });
  }
});

export default router;