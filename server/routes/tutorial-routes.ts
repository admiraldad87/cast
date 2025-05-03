import express from 'express';
import { db } from '@db';
import { checkPermission } from '../middleware/check-permission';
import { eq, and, desc, asc, count, sql } from 'drizzle-orm';
import { z } from 'zod';
import { tutorials, tutorialSteps, userTutorialProgress } from '@db/schema';

// IMPORTANT: Route registration order matters in Express!
// More specific routes must be registered BEFORE wildcard/parameter routes
// Otherwise, Express will match the generic route first and never reach the specific ones

const router = express.Router();

// Find onboarding tutorial ID - now returns null to disable any automatic onboarding
async function findOnboardingTutorialId() {
  // No longer automatically find any onboarding tutorials
  // Tutorials must be explicitly triggered by context
  console.log("Automatic tutorial lookup disabled - must be explicitly triggered");
  return null;
}

// Add an endpoint to find onboarding tutorials
router.get('/onboarding', async (req, res) => {
  try {
    console.log("Onboarding tutorial lookup endpoint called - returning null by design");
    // This endpoint now intentionally returns null to prevent automatic tutorials
    // Tutorials must be explicitly triggered by context/UI
    res.json(null);
  } catch (error) {
    console.error('Error finding onboarding tutorial:', error);
    res.status(500).json({ error: 'Failed to find onboarding tutorial' });
  }
});

// Find tutorials for a specific page route
router.get('/by-route', async (req, res) => {
  try {
    const route = req.query.route as string;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!route) {
      return res.status(400).json({ error: 'Route parameter is required' });
    }

    console.log(`Looking for tutorials for route: ${route}`);

    // Default to empty array if no tutorials found
    const tutorialResult = await db.execute(`
      SELECT t.*, ts.*
      FROM tutorials t
      LEFT JOIN tutorial_steps ts ON t.id = ts."tutorialId"
      WHERE t."triggerPage" = '${route.replace(/'/g, "''")}'
      AND t.status = 'published'
      AND t."autoStart" = true
      ORDER BY ts."order" ASC
    `);

    const tutorials = tutorialResult.rows || [];

    // Find tutorials that match the current route
    const { rows: matchingTutorials } = await db.execute(`
      SELECT t.*, s.id as step_id, s.title as step_title, s.content, s."stepType", s."stepReward", s."order"
      FROM "tutorials" t
      LEFT JOIN "tutorial_steps" s ON t.id = s."tutorialId"
      WHERE t."triggerPage" = '${route.replace(/'/g, "''")}'
      AND t."status" = 'published' 
      AND t."autoStart" = true
      ORDER BY s."order" ASC
    `);

    console.log('Found tutorials for route:', route, matchingTutorials);

    if (!matchingTutorials || matchingTutorials.length === 0) {
      return res.json({ tutorials: [] });
    }

    // Get tutorial IDs for the matched tutorials
    const tutorialIds = matchingTutorials.map(t => Number(t.id));

    // Check user progress for these tutorials
    const { rows: userProgress } = await db.execute(`
      SELECT * FROM "user_tutorial_progress"
      WHERE "userId" = ${userId} AND "tutorialId" IN (${tutorialIds.join(',')})
    `);

    // Create a map of tutorial ID to progress
    const progressMap = userProgress.reduce((map, progress) => {
      map[progress.tutorialId] = progress;
      return map;
    }, {});

    // Fetch steps for these tutorials
    const { rows: steps } = await db.execute(`
      SELECT * FROM "tutorial_steps"
      WHERE "tutorialId" IN (${tutorialIds.join(',')})
      ORDER BY "tutorialId", "order" ASC
    `);

    // Group steps by tutorial ID
    const stepsByTutorial = steps.reduce((map, step) => {
      const tutorialId = Number(step.tutorialId);
      if (!map[tutorialId]) map[tutorialId] = [];
      map[tutorialId].push(step);
      return map;
    }, {});

    // Enrich tutorials with steps and progress data
    const enrichedTutorials = matchingTutorials.map(tutorial => {
      const tutorialId = Number(tutorial.id);
      const userProgressData = progressMap[tutorialId] || null;
      return {
        ...tutorial,
        steps: stepsByTutorial[tutorialId] || [],
        progress: userProgressData,
        // Only show if it's set to autoStart and not already completed or skipped
        shouldAutoStart: tutorial.autoStart && 
          (!userProgressData || (!userProgressData.completed && !userProgressData.skipped))
      };
    });

    res.json({ tutorials: enrichedTutorials });
  } catch (error) {
    console.error('Error finding tutorials for route:', error);
    res.status(500).json({ error: 'Failed to find tutorials for route' });
  }
});

// Get tutorial status for a specific tutorial
router.get('/status', async (req, res) => {
  try {
    // If no tutorialId provided, try to find the onboarding tutorial
    let tutorialId = req.query.tutorialId ? Number(req.query.tutorialId) : null;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // If no tutorialId provided, find the onboarding tutorial
    if (!tutorialId) {
      tutorialId = await findOnboardingTutorialId();
      if (!tutorialId) {
        return res.status(404).json({ error: 'No tutorial found' });
      }
    }

    // Make sure tutorialId is a valid number to prevent SQL injection or NaN errors
    const tutorialIdSafe = Number.isNaN(Number(tutorialId)) ? null : Number(tutorialId);
    if (tutorialIdSafe === null) {
      return res.status(400).json({ error: 'Invalid tutorial ID' });
    }

    // Use raw SQL query to handle column name capitalization issues
    const { rows } = await db.execute(`
      SELECT * FROM "user_tutorial_progress" 
      WHERE "userId" = ${userId} AND "tutorialId" = ${tutorialIdSafe}
    `);

    const progress = rows.length > 0 ? rows[0] : null;

    // Find tutorial details using raw SQL due to schema mismatches
    const { rows: tutorialData } = await db.execute(`
      SELECT * FROM "tutorials" WHERE "id" = ${tutorialIdSafe}
    `);

    const tutorial = tutorialData.length > 0 ? tutorialData[0] : null;

    if (tutorial) {
      // Get steps with correct ordering
      const { rows: stepsData } = await db.execute(`
        SELECT * FROM "tutorial_steps" 
        WHERE "tutorialId" = ${tutorialIdSafe}
        ORDER BY "order" ASC
      `);

      tutorial.steps = stepsData;
    }

    if (!tutorial) {
      return res.status(404).json({ error: 'Tutorial not found' });
    }

    const completed = progress?.completed === true;
    const skipped = progress?.skipped === true;
    const currentStep = progress?.currentStepId ? Number(progress.currentStepId) : 0;

    // Determine if we should show the tutorial
    // Logic: Show if not completed and not skipped, or if not auto-start (for triggered tutorials)
    const showTutorial = !completed && !skipped;

    res.json({
      tutorialId,
      title: tutorial.title,
      description: tutorial.description,
      totalSteps: ((tutorial as any).steps || []).length,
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

// IMPORTANT: Specific routes like /list must come before wildcard routes like /:id
// Get tutorials with pagination (for admin management)
router.get('/list', async (req, res) => {
  try {
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;

    console.log('Tutorial list request:', {
      userId,
      isAdmin,
      query: req.query
    });

    // Parse pagination parameters
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 5;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    // Get total count of tutorials
    const { rows: countResult } = await db.execute(`
      SELECT COUNT(*) as total FROM "tutorials"
    `);

    const totalTutorials = parseInt(countResult[0]?.total || '0');
    const totalPages = Math.ceil(totalTutorials / pageSize);

    // Calculate offset for pagination
    const offset = (page - 1) * pageSize;

    console.log('Fetching tutorials with params:', { page, pageSize, offset });

    // Get paginated tutorials with error handling
    const { rows: tutorials } = await db.execute(`
      SELECT * FROM tutorials
      ORDER BY "createdAt" DESC
      LIMIT ${pageSize} OFFSET ${offset}
    `).catch(err => {
      console.error('Error fetching tutorials:', err);
      return { rows: [] };
    });

    // Only proceed if we found tutorials
    if (!tutorials || tutorials.length === 0) {
      // Return early with pagination metadata if no tutorials found
      return res.json({
        tutorials: [],
        pagination: {
          page,
          pageSize,
          pages: totalPages,
          total: totalTutorials
        }
      });
    }

    // Get tutorial IDs for the current page
    const tutorialIds = tutorials.map(t => Number(t.id));

    if (tutorialIds.length === 0) {
      // Return early with pagination metadata if no tutorials found
      return res.json({
        tutorials: [],
        pagination: {
          page,
          pageSize,
          pages: totalPages,
          total: totalTutorials
        }
      });
    }

    // Fetch steps for only the current page's tutorials - make sure we have at least one ID
    const { rows: pageSteps } = tutorialIds.length > 0 ? await db.execute(`
      SELECT * FROM "tutorial_steps" 
      WHERE "tutorialId" IN (${tutorialIds.join(',')})
      ORDER BY "tutorialId", "order" ASC
    `) : { rows: [] };

    // Organize steps by tutorial ID
    const stepsByTutorial: Record<number, any[]> = pageSteps.reduce((acc: Record<number, any[]>, step: any) => {
      const tutorialId = Number(step.tutorialId);
      if (!acc[tutorialId]) acc[tutorialId] = [];
      acc[tutorialId].push(step);
      return acc;
    }, {});

    // Get usage statistics for only the current page's tutorials
    const { rows: statsRows } = tutorialIds.length > 0 ? await db.execute(`
      SELECT 
        "tutorialId",
        COUNT(*) AS user_progress_count,
        SUM(CASE WHEN "completed" = true THEN 1 ELSE 0 END) AS completed_count,
        SUM(CASE WHEN "skipped" = true THEN 1 ELSE 0 END) AS skipped_count
      FROM "user_tutorial_progress"
      WHERE "tutorialId" IN (${tutorialIds.join(',')})
      GROUP BY "tutorialId"
    `) : { rows: [] };

    // Create a map of tutorial ID to stats
    const statsMap: Record<number, {
      userProgressCount: number;
      completedCount: number;
      skippedCount: number;
    }> = statsRows.reduce((acc: Record<number, any>, stat: any) => {
      const tutorialId = Number(stat.tutorialId || 0);
      if (tutorialId > 0) {
        acc[tutorialId] = {
          userProgressCount: parseInt(stat.user_progress_count?.toString() || '0'),
          completedCount: parseInt(stat.completed_count?.toString() || '0'),
          skippedCount: parseInt(stat.skipped_count?.toString() || '0')
        };
      }
      return acc;
    }, {});

    // Combine tutorials with their steps and stats
    const tutorialsWithData = tutorials.map(tutorial => {
      const tutorialId = Number(tutorial.id);
      return {
        ...tutorial,
        steps: stepsByTutorial[tutorialId] || [],
        userProgressCount: statsMap[tutorialId]?.userProgressCount || 0,
        completedCount: statsMap[tutorialId]?.completedCount || 0,
        skippedCount: statsMap[tutorialId]?.skippedCount || 0
      };
    });

    // Return tutorials with pagination metadata
    res.json({
      tutorials: tutorialsWithData,
      pagination: {
        page,
        pageSize,
        pages: totalPages, // Changed from totalPages to pages to match frontend expectations
        total: totalTutorials // Changed from totalItems to total to match frontend expectations
      }
    });
  } catch (error) {
    console.error('Error fetching tutorials list:', error);
    res.status(500).json({ error: 'Failed to fetch tutorials' });
  }
});

// This must be registered AFTER all specific routes like /list
// Express matches routes in the order they are registered
// Get details of a specific tutorial with steps and stats 
router.get('/:id', async (req, res) => {
  try {
    const tutorialId = Number(req.params.id);
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Removed admin permission check to allow regular users to view tutorials

    // Fetch tutorial details using raw SQL due to schema mismatches
    // Make sure tutorialId is a valid number to prevent SQL injection or NaN errors
    const tutorialIdSafe = Number.isNaN(Number(tutorialId)) ? null : Number(tutorialId);

    if (tutorialIdSafe === null) {
      return res.status(400).json({ error: 'Invalid tutorial ID' });
    }
    const { rows: tutorialData } = await db.execute(`
      SELECT * FROM "tutorials" WHERE "id" = ${tutorialIdSafe}
    `);

    const tutorial = tutorialData.length > 0 ? tutorialData[0] : null;

    if (tutorial) {
      // Get steps with correct ordering
      const { rows: stepsData } = await db.execute(`
        SELECT 
          id,
          "tutorialId",
          title,
          content,
          "stepType",
          "stepReward",
          "order",
          "createdAt",
          "updatedAt"
        FROM "tutorial_steps" 
        WHERE "tutorialId" = ${tutorialIdSafe}
        ORDER BY "order" ASC
      `);

      console.log('Steps data for tutorial:', tutorialIdSafe, stepsData);
      tutorial.steps = stepsData || [];
    }

    if (!tutorial) {
      return res.status(404).json({ error: 'Tutorial not found' });
    }

    // Get usage statistics
    const { rows: progressStats } = await db.execute(`
      SELECT
        COUNT(*) AS user_progress_count,
        SUM(CASE WHEN "completed" = true THEN 1 ELSE 0 END) AS completed_count,
        SUM(CASE WHEN "skipped" = true THEN 1 ELSE 0 END) AS skipped_count
      FROM "user_tutorial_progress"
      WHERE "tutorialId" = ${tutorialIdSafe}
    `);

    // Ensure stats are properly typed for TypeScript
    const stats = progressStats.length > 0 ? progressStats[0] : {
      user_progress_count: "0",
      completed_count: "0",
      skipped_count: "0"
    };

    // Parse stat values with appropriate type handling
    const userProgressCount = parseInt(stats.user_progress_count?.toString() || '0');
    const completedCount = parseInt(stats.completed_count?.toString() || '0');
    const skippedCount = parseInt(stats.skipped_count?.toString() || '0');

    // Combine tutorial data with stats
    const tutorialWithStats = {
      ...tutorial,
      userProgressCount,
      completedCount,
      skippedCount
    };

    res.json(tutorialWithStats);
  } catch (error) {
    console.error('Error fetching tutorial details:', error);
    res.status(500).json({ error: 'Failed to fetch tutorial details' });
  }
});

// Mark tutorial as completed
router.post('/complete', async (req, res) => {
  try {
    let { tutorialId } = req.body;

    // If no tutorial ID provided, find the onboarding tutorial
    if (!tutorialId) {
      tutorialId = await findOnboardingTutorialId();
      if (!tutorialId) {
        return res.status(404).json({ error: 'No tutorial found' });
      }
    }

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Use raw SQL to check if there's existing progress
    const { rows } = await db.execute(`
      SELECT * FROM "user_tutorial_progress" 
      WHERE "userId" = ${userId} AND "tutorialId" = ${tutorialId}
    `);

    const existingProgress = rows.length > 0 ? rows[0] : null;

    if (existingProgress) {
      // Update existing record with raw SQL
      const now = new Date().toISOString();
      await db.execute(`
        UPDATE "user_tutorial_progress" 
        SET "completed" = true, "skipped" = false, "completedAt" = '${now}'
        WHERE "id" = ${existingProgress.id}
      `);
    } else {
      // Check for valid steps first to handle foreign key constraint
      const { rows: stepsCheck } = await db.execute(`
        SELECT id FROM "tutorial_steps" 
        WHERE "tutorialId" = ${tutorialId}
        ORDER BY "order" ASC
        LIMIT 1
      `);

      // Create new record with raw SQL - use null for currentStepId if no steps exist
      const now = new Date().toISOString();
      const firstStepId = stepsCheck.length > 0 ? stepsCheck[0].id : null;

      await db.execute(`
        INSERT INTO "user_tutorial_progress" 
        ("userId", "tutorialId", "completed", "skipped", "currentStepId", "completedAt")
        VALUES (${userId}, ${tutorialId}, true, false, ${firstStepId !== null ? firstStepId : 'NULL'}, '${now}')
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
router.post('/skip', async (req, res) => {
  try {
    let { tutorialId } = req.body;

    // If no tutorial ID provided, find the onboarding tutorial
    if (!tutorialId) {
      tutorialId = await findOnboardingTutorialId();
      if (!tutorialId) {
        return res.status(404).json({ error: 'No tutorial found' });
      }
    }

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Use raw SQL to check if there's existing progress
    const { rows } = await db.execute(`
      SELECT * FROM "user_tutorial_progress" 
      WHERE "userId" = ${userId} AND "tutorialId" = ${tutorialId}
    `);

    const existingProgress = rows.length > 0 ? rows[0] : null;

    if (existingProgress) {
      // Update existing record with raw SQL
      const now = new Date().toISOString();
      await db.execute(`
        UPDATE "user_tutorial_progress" 
        SET "skipped" = true, "skippedAt" = '${now}'
        WHERE "id" = ${existingProgress.id}
      `);
    } else {
      // Check for valid steps first to handle foreign key constraint
      const { rows: stepsCheck } = await db.execute(`
        SELECT id FROM "tutorial_steps" 
        WHERE "tutorialId" = ${tutorialId}
        ORDER BY "order" ASC
        LIMIT 1
      `);

      // Create new record with raw SQL - use null for currentStepId if no steps exist
      const now = new Date().toISOString();
      const firstStepId = stepsCheck.length > 0 ? stepsCheck[0].id : null;

      await db.execute(`
        INSERT INTO "user_tutorial_progress" 
        ("userId", "tutorialId", "completed", "skipped", "currentStepId", "skippedAt")
        VALUES (${userId}, ${tutorialId}, false, true, ${firstStepId !== null ? firstStepId : 'NULL'}, '${now}')
      `);
    }

    res.json({ success: true, message: 'Tutorial marked as skipped' });
  } catch (error) {
    console.error('Error skipping tutorial:', error);
    res.status(500).json({ error: 'Failed to skip tutorial' });
  }
});

// Update current tutorial step
// Universal progress endpoint that can handle step updates, completion, and skipping
router.post('/progress', async (req, res) => {
  try {
    let { tutorialId, step, completed, skipped } = req.body;
    
    // If no tutorial ID provided, find the onboarding tutorial
    if (!tutorialId) {
      tutorialId = await findOnboardingTutorialId();
      if (!tutorialId) {
        return res.status(404).json({ error: 'No tutorial found' });
      }
    }

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Handle guest users (userId = -1) by returning success without attempting DB operations
    if (userId === -1) {
      return res.json({ success: true, message: 'Tutorial progress acknowledged (guest mode)' });
    }

    // Use raw SQL to check if there's existing progress
    const { rows } = await db.execute(`
      SELECT * FROM "user_tutorial_progress" 
      WHERE "userId" = ${userId} AND "tutorialId" = ${tutorialId}
    `);

    const existingProgress = rows.length > 0 ? rows[0] : null;
    const now = new Date().toISOString();

    try {
      // Handle different types of progress updates
      if (existingProgress) {
        // Prepare update statements based on what was provided
        let updates = [];
        
        if (step !== undefined) {
          // Check what columns exist in the table
          const { rows: columnInfo } = await db.execute(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'user_tutorial_progress'
          `);

          const columns = columnInfo.map(col => ((col.column_name as string) || '').toLowerCase());
          
          // Determine correct column name for step
          let stepColumnName = "currentStepId";
          if (!columns.includes("currentstepid") && columns.includes("currentstep")) {
            stepColumnName = "currentStep";
          }
          
          updates.push(`"${stepColumnName}" = ${step}`);
        }
        
        if (completed === true) {
          updates.push(`"completed" = true`);
          updates.push(`"completedAt" = '${now}'`);
          // If marking as completed, also ensure it's not skipped
          updates.push(`"skipped" = false`);
        }
        
        if (skipped === true) {
          updates.push(`"skipped" = true`);
          updates.push(`"skippedAt" = '${now}'`);
        }
        
        // Add updatedAt if it exists
        const { rows: columnCheck } = await db.execute(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = 'user_tutorial_progress' AND column_name = 'updatedAt'
        `);
        
        if (columnCheck.length > 0) {
          updates.push(`"updatedAt" = '${now}'`);
        }
        
        // Only run update if we have something to update
        if (updates.length > 0) {
          await db.execute(`
            UPDATE "user_tutorial_progress" 
            SET ${updates.join(', ')}
            WHERE "id" = ${existingProgress.id}
          `);
        }
      } else {
        // Create new progress record if none exists
        // First check for valid steps
        const { rows: stepsCheck } = await db.execute(`
          SELECT id FROM "tutorial_steps" 
          WHERE "tutorialId" = ${tutorialId}
          ORDER BY "order" ASC
          LIMIT 1
        `);

        const firstStepId = stepsCheck.length > 0 ? stepsCheck[0].id : null;
        
        // Build insert columns and values
        let columns = ['"userId"', '"tutorialId"'];
        let values = [`${userId}`, `${tutorialId}`];
        
        // Default values
        let completedVal = completed === true;
        let skippedVal = skipped === true;
        
        columns.push('"completed"');
        values.push(completedVal ? 'true' : 'false');
        
        columns.push('"skipped"');
        values.push(skippedVal ? 'true' : 'false');
        
        // Handle step
        // Check what columns exist in the table
        const { rows: columnInfo } = await db.execute(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = 'user_tutorial_progress'
        `);

        const columns_list = columnInfo.map(col => ((col.column_name as string) || '').toLowerCase());
        
        // Determine correct column name for step
        let stepColumnName = "currentStepId";
        if (!columns_list.includes("currentstepid") && columns_list.includes("currentstep")) {
          stepColumnName = "currentStep";
        }
        
        // Add step if provided, otherwise use first step
        if (step !== undefined) {
          columns.push(`"${stepColumnName}"`);
          values.push(`${step}`);
        } else if (firstStepId !== null) {
          columns.push(`"${stepColumnName}"`);
          values.push(`${firstStepId}`);
        }
        
        // Add timestamps as needed
        if (completedVal) {
          columns.push('"completedAt"');
          values.push(`'${now}'`);
        }
        
        if (skippedVal) {
          columns.push('"skippedAt"');
          values.push(`'${now}'`);
        }
        
        // Check for createdAt and updatedAt columns
        if (columns_list.includes("createdat")) {
          columns.push('"createdAt"');
          values.push(`'${now}'`);
        }
        
        if (columns_list.includes("updatedat")) {
          columns.push('"updatedAt"');
          values.push(`'${now}'`);
        }
        
        // Create new record
        await db.execute(`
          INSERT INTO "user_tutorial_progress" (${columns.join(', ')})
          VALUES (${values.join(', ')})
        `);
      }
      
      // Award BassCoins if completing tutorial
      if (completed === true) {
        try {
          // Try to award BassCoins, but don't fail if it doesn't work
          // We'll just import from db directly and create balance entries instead
          // since require() doesn't work with ESM modules
          
          console.log(`Awarding BassCoins for completing tutorial ${tutorialId} to user ${userId}`);
          
          // Instead of updating a non-existent column, just record the transaction
          // The balance is calculated dynamically by summing transactions
          const awardAmount = 50; // Points for completing a tutorial
          
          // Record the transaction - use the correct table name bass_coins_transactions and correct format
          // Query the tutorial name to include it in the description
          let tutorialName = "Tutorial";
          try {
            const { rows: tutorialRows } = await db.execute(`
              SELECT title FROM tutorials WHERE id = ${tutorialId}
            `);
            if (tutorialRows.length > 0) {
              tutorialName = tutorialRows[0].title;
            }
          } catch (e) {
            console.error("Could not get tutorial name:", e);
          }
          
          // Now insert the transaction with better description
          await db.execute(`
            INSERT INTO bass_coins_transactions (
              user_id, 
              amount, 
              transaction_type, 
              description, 
              created_at
            ) VALUES (
              ${userId}, 
              ${awardAmount}, 
              'earned', 
              'Completed tutorial: ${tutorialName}', 
              '${new Date().toISOString()}'
            )
          `);
          
          console.log(`Successfully awarded ${awardAmount} BassCoins to user ${userId}`);
        } catch (coinError) {
          console.error('Error awarding BassCoins for tutorial completion:', coinError);
          // Continue even if BassCoins award fails
        }
      }

      res.json({ success: true, message: 'Tutorial progress updated' });
    } catch (dbError: any) {
      console.error("Database operation error:", dbError);
      return res.status(500).json({ 
        error: 'Failed to update tutorial progress', 
        details: dbError?.message || "Unknown database error"
      });
    }
  } catch (error) {
    console.error('Error updating tutorial progress:', error);
    res.status(500).json({ error: 'Failed to update tutorial progress' });
  }
});

// Keeping the existing update-step endpoint for backward compatibility
router.post('/update-step', async (req, res) => {
  try {
    let { tutorialId, step } = req.body;

    // If no tutorial ID provided, find the onboarding tutorial
    if (!tutorialId) {
      tutorialId = await findOnboardingTutorialId();
      if (!tutorialId) {
        return res.status(404).json({ error: 'No tutorial found' });
      }
    }

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Handle guest users (userId = -1) by returning success without attempting DB operations
    if (userId === -1) {
      return res.json({ success: true, message: 'Tutorial step acknowledged (guest mode)' });
    }

    if (step === undefined) {
      return res.status(400).json({ error: 'Step is required' });
    }

    // Use raw SQL to check if there's existing progress
    const { rows } = await db.execute(`
      SELECT * FROM "user_tutorial_progress" 
      WHERE "userId" = ${userId} AND "tutorialId" = ${tutorialId}
    `);

    const existingProgress = rows.length > 0 ? rows[0] : null;

    try {
      if (existingProgress) {
        // Update existing record with raw SQL
        const now = new Date().toISOString();

        // Check what columns exist in the table
        const { rows: columnInfo } = await db.execute(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = 'user_tutorial_progress'
        `);

        const columns = columnInfo.map(col => ((col.column_name as string) || '').toLowerCase());

        // Determine correct column name
        let stepColumnName = "currentStepId";
        if (!columns.includes("currentstepid") && columns.includes("currentstep")) {
          stepColumnName = "currentStep";
        }

        const hasUpdatedAt = columns.includes("updatedat");

        // Use the proper column name and conditionally include updatedAt
        await db.execute(`
          UPDATE "user_tutorial_progress" 
          SET "${stepColumnName}" = ${step}${hasUpdatedAt ? `, "updatedAt" = '${now}'` : ''}
          WHERE "id" = ${existingProgress.id}
        `);
      } else {
        // Create new record with raw SQL using proper column name
        const now = new Date().toISOString();

        // Check what columns exist in the table
        const { rows: columnInfo } = await db.execute(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = 'user_tutorial_progress'
        `);

        const columns = columnInfo.map(col => ((col.column_name as string) || '').toLowerCase());

        // Determine correct column name
        let stepColumnName = "currentStepId";
        if (!columns.includes("currentstepid") && columns.includes("currentstep")) {
          stepColumnName = "currentStep";
        }

        const hasUpdatedAt = columns.includes("updatedat");

        // Build the query dynamically based on available columns
        let columnNames = `"userId", "tutorialId", "completed", "skipped", "${stepColumnName}"`;
        let columnValues = `${userId}, ${tutorialId}, false, false, ${step}`;

        if (hasUpdatedAt) {
          columnNames += `, "updatedAt"`;
          columnValues += `, '${now}'`;
        }

        await db.execute(`
          INSERT INTO "user_tutorial_progress" (${columnNames})
          VALUES (${columnValues})
        `);
      }
    } catch (dbError: any) {
      console.error("Database operation error:", dbError);
      return res.status(500).json({ 
        error: 'Failed to update tutorial step', 
        details: dbError?.message || "Unknown database error"
      });
    }

    res.json({ success: true, message: 'Tutorial step updated' });
  } catch (error) {
    console.error('Error updating tutorial step:', error);
    res.status(500).json({ error: 'Failed to update tutorial step' });
  }
});

// Reset tutorial progress (mainly for admins to test)
router.post('/reset', async (req, res) => {
  try {
    let { tutorialId } = req.body;

    // If no tutorial ID provided, find the onboarding tutorial
    if (!tutorialId) {
      tutorialId = await findOnboardingTutorialId();
      if (!tutorialId) {
        return res.status(404).json({ error: 'No tutorial found' });
      }
    }

    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Handle guest users (userId = -1) by returning success without attempting DB operations
    if (userId === -1) {
      return res.json({ success: true, message: 'Tutorial progress reset acknowledged (guest mode)' });
    }

    // Delete any existing progress
    await db.execute(`
      DELETE FROM "user_tutorial_progress"
      WHERE "userId" = ${userId} AND "tutorialId" = ${tutorialId}
    `);

    res.json({ success: true, message: 'Tutorial progress reset successfully' });
  } catch (error) {
    console.error('Error resetting tutorial progress:', error);
    res.status(500).json({ error: 'Failed to reset tutorial progress' });
  }
});

// DO NOT use another `/list` route here - already defined earlier in the file
// Using a duplicate route would create conflicts

// Create new tutorial
router.post('/', async (req, res) => {
  try {
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    const tutorialSchema = z.object({
      title: z.string().min(2, "Title must be at least 2 characters"),
      description: z.string().optional().nullable(),
      icon: z.string().optional().nullable(),
      requiredRole: z.string().default("user"),
      status: z.enum(["draft", "published", "archived"]).default("draft"),
      isOnboarding: z.boolean().default(false),
      autoStart: z.boolean().default(false),
      skippable: z.boolean().default(true),
      triggerPage: z.string().optional().nullable(),
    });

    const validatedData = tutorialSchema.parse(req.body);

    // Insert into database using raw SQL
    const now = new Date().toISOString();
    const { rows } = await db.execute(`
      INSERT INTO "tutorials" (
        "title", 
        "description", 
        "icon", 
        "requiredRole", 
        "status", 
        "isOnboarding", 
        "autoStart", 
        "skippable", 
        "triggerPage", 
        "createdAt", 
        "updatedAt",
        "createdBy"
      )
      VALUES (
        '${validatedData.title}', 
        ${validatedData.description ? `'${validatedData.description}'` : 'NULL'}, 
        ${validatedData.icon ? `'${validatedData.icon}'` : 'NULL'}, 
        '${validatedData.requiredRole}', 
        '${validatedData.status}', 
        ${validatedData.isOnboarding}, 
        ${validatedData.autoStart}, 
        ${validatedData.skippable}, 
        ${validatedData.triggerPage ? `'${validatedData.triggerPage}'` : 'NULL'}, 
        '${now}', 
        '${now}',
        ${userId}
      )
      RETURNING *
    `);

    const newTutorial = rows[0];

    res.status(201).json(newTutorial);
  } catch (error) {
    console.error('Error creating tutorial:', error);
    res.status(500).json({ error: 'Failed to create tutorial' });
  }
});

// Update tutorial endpoint
router.patch('/:id', async (req, res) => {
  try {
    const tutorialId = Number(req.params.id);
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    const { title, description, icon, requiredRole, status, isOnboarding, autoStart, skippable, triggerPage } = req.body;

    // Update tutorial
    const now = new Date().toISOString();
    const { rows } = await db.execute(`
      UPDATE "tutorials" SET
        "title" = '${title.replace(/'/g, "''")}',
        "description" = ${description ? `'${description.replace(/'/g, "''")}'` : 'NULL'},
        "icon" = ${icon ? `'${icon.replace(/'/g, "''")}'` : 'NULL'},
        "requiredRole" = '${requiredRole}',
        "status" = '${status}',
        "isOnboarding" = ${isOnboarding},
        "autoStart" = ${autoStart},
        "skippable" = ${skippable},
        "triggerPage" = ${triggerPage ? `'${triggerPage.replace(/'/g, "''")}'` : 'NULL'},
        "updatedAt" = '${now}',
        "updatedBy" = ${userId}
      WHERE "id" = ${tutorialId}
      RETURNING *
    `);

    const updatedTutorial = rows[0];
    res.json(updatedTutorial);
  } catch (error) {
    console.error('Error updating tutorial:', error);
    res.status(500).json({ error: 'Failed to update tutorial' });
  }
});

// Reset tutorial for all users
router.post('/:id/reset-all', async (req, res) => {
  try {
    const tutorialId = Number(req.params.id);
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    // Delete all progress for this tutorial
    await db.execute(`
      DELETE FROM user_tutorial_progress
      WHERE "tutorialId" = ${tutorialId}
    `);

    res.json({ success: true, message: 'Tutorial progress reset for all users' });
  } catch (error) {
    console.error('Error resetting tutorial for all users:', error);
    res.status(500).json({ error: 'Failed to reset tutorial progress' });
  }
});

// Delete tutorial  
router.delete('/:id', async (req, res) => {
  try {
    const tutorialId = Number(req.params.id);
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    console.log(`Attempting to delete tutorial with ID: ${tutorialId}`);

    // Check if tutorial exists using raw SQL
    const { rows: existingTutorial } = await db.execute(`
      SELECT * FROM tutorials WHERE id = ${tutorialId}
    `);

    if (existingTutorial.length === 0) {
      return res.status(404).json({ error: 'Tutorial not found' });
    }

    console.log(`Tutorial found, beginning deletion process`);

    // First, get all the step IDs associated with this tutorial
    const { rows: tutorialSteps } = await db.execute(`
      SELECT id FROM tutorial_steps 
      WHERE "tutorialId" = ${tutorialId}
    `);
    
    const stepIds = tutorialSteps.map(step => step.id);
    console.log(`Found ${stepIds.length} steps associated with tutorial ${tutorialId}`);
    
    // Clear references to any tutorial steps in user progress
    if (stepIds.length > 0) {
      await db.execute(`
        UPDATE user_tutorial_progress
        SET "currentStepId" = NULL
        WHERE "currentStepId" IN (${stepIds.join(',')})
      `);
      console.log(`Cleared step references in user progress`);
    }

    // Now delete user progress
    await db.execute(`
      DELETE FROM user_tutorial_progress
      WHERE "tutorialId" = ${tutorialId}
    `);
    console.log(`Deleted user progress for tutorial ${tutorialId}`);
    
    // Then delete steps
    await db.execute(`
      DELETE FROM tutorial_steps
      WHERE "tutorialId" = ${tutorialId}
    `);
    console.log(`Deleted steps for tutorial ${tutorialId}`);
    
    // Finally delete the tutorial
    await db.execute(`
      DELETE FROM tutorials
      WHERE id = ${tutorialId}
    `);
    console.log(`Deleted tutorial ${tutorialId}`);

    console.log(`Successfully deleted tutorial with ID: ${tutorialId}`);
    res.json({ success: true, message: 'Tutorial deleted successfully' });
  } catch (error) {
    // Improved error logging
    console.error('Error deleting tutorial:', error);
    let errorMessage = 'Failed to delete tutorial';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    res.status(500).json({ error: errorMessage });
  }
});

// Add a new tutorial step
router.post('/:tutorialId/steps', async (req, res) => {
  try {
    const tutorialId = Number(req.params.tutorialId);
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    console.log('Received request to add step:', JSON.stringify(req.body));

    // Use a more flexible schema with better error handling
    const stepSchema = z.object({
      title: z.string().min(2, "Title must be at least 2 characters"),
      content: z.string().min(5, "Content must be at least 5 characters"),
      stepType: z.string().default("text"),
      stepReward: z.coerce.number().default(0), // Using coerce to handle string inputs
      order: z.coerce.number().min(1, "Order must be at least 1"), // Using coerce to handle string inputs
    });

    try {
      var validatedData = stepSchema.parse(req.body);
      console.log('Validated data:', validatedData);
    } catch (validationError) {
      console.error('Validation error:', validationError);
      // If validation fails, return specific error messages
      if (validationError instanceof z.ZodError) {
        const errors = validationError.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }));
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: errors 
        });
      }
      throw validationError; // Re-throw if it's not a ZodError
    }

    // Check if tutorial exists
    const { rows: existingRows } = await db.execute(`
      SELECT * FROM "tutorials" WHERE "id" = ${tutorialId}
    `);

    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Tutorial not found' });
    }

    // Insert step with properly escaped SQL
    const now = new Date().toISOString();

    // Properly escape string values
    const escapedTitle = validatedData.title.replace(/'/g, "''");
    const escapedContent = validatedData.content.replace(/'/g, "''");
    const escapedStepType = validatedData.stepType.replace(/'/g, "''");

    // Get the next available order number if not specified or invalid
    if (!validatedData.order || validatedData.order < 1) {
      const { rows: orderRows } = await db.execute(`
        SELECT COALESCE(MAX("order"), 0) + 1 as next_order
        FROM "tutorial_steps"
        WHERE "tutorialId" = ${tutorialId}
      `);
      validatedData.order = orderRows[0].next_order || 1;
      console.log(`Automatically assigned order: ${validatedData.order}`);
    }

    const { rows } = await db.execute(`
      INSERT INTO "tutorial_steps" (
        "tutorialId",
        "title",
        "content",
        "stepType",
        "stepReward",
        "order",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        ${tutorialId},
        '${escapedTitle}',
        '${escapedContent}',
        '${escapedStepType}',
        ${validatedData.stepReward},
        ${validatedData.order},
        '${now}',
        '${now}'
      )
      RETURNING *
    `);

    const newStep = rows[0];
    console.log('New step created:', newStep);

    // Update the tutorial's totalReward
    await db.execute(`
      UPDATE "tutorials"
      SET "totalReward" = (
        SELECT COALESCE(SUM("stepReward"), 0)
        FROM "tutorial_steps"
        WHERE "tutorialId" = ${tutorialId}
      )
      WHERE "id" = ${tutorialId}
    `);

    res.status(201).json(newStep);
  } catch (error) {
    console.error('Error adding tutorial step:', error);
    // Provide more detailed error information
    let errorMessage = 'Failed to add tutorial step';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    res.status(500).json({ error: errorMessage });
  }
});

// Update a tutorial step
router.patch('/:tutorialId/steps/:stepId', async (req, res) => {
  try {
    const tutorialId = Number(req.params.tutorialId);
    const stepId = Number(req.params.stepId);
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    console.log('Received request to update step:', JSON.stringify(req.body));

    // Use a more flexible schema with better error handling
    const stepSchema = z.object({
      title: z.string().min(2, "Title must be at least 2 characters"),
      content: z.string().min(5, "Content must be at least 5 characters"),
      stepType: z.string(),
      stepReward: z.coerce.number().default(0), // Using coerce to handle string inputs
      order: z.coerce.number().min(1, "Order must be at least 1"), // Using coerce to handle string inputs
    });

    try {
      var validatedData = stepSchema.parse(req.body);
      console.log('Validated data:', validatedData);
    } catch (validationError) {
      console.error('Validation error:', validationError);
      // If validation fails, return specific error messages
      if (validationError instanceof z.ZodError) {
        const errors = validationError.errors.map(err => ({
          field: err.path.join('.'),
          message: err.message
        }));
        return res.status(400).json({ 
          error: 'Validation failed', 
          details: errors 
        });
      }
      throw validationError; // Re-throw if it's not a ZodError
    }

    // Check if step exists
    const { rows: existingRows } = await db.execute(`
      SELECT * FROM "tutorial_steps" 
      WHERE "id" = ${stepId} AND "tutorialId" = ${tutorialId}
    `);

    if (existingRows.length === 0) {
      return res.status(404).json({ error: 'Tutorial step not found' });
    }

    // Update step with properly escaped SQL
    const now = new Date().toISOString();
    // Properly escape string values
    const escapedTitle = validatedData.title.replace(/'/g, "''");
    const escapedContent = validatedData.content.replace(/'/g, "''");
    const escapedStepType = validatedData.stepType.replace(/'/g, "''");

    const { rows } = await db.execute(`
      UPDATE "tutorial_steps" SET
        "title" = '${escapedTitle}',
        "content" = '${escapedContent}',
        "stepType" = '${escapedStepType}',
        "stepReward" = ${validatedData.stepReward},
        "order" = ${validatedData.order},
        "updatedAt" = '${now}'
      WHERE "id" = ${stepId} AND "tutorialId" = ${tutorialId}
      RETURNING *
    `);

    const updatedStep = rows[0];
    console.log('Updated step:', updatedStep);

    // Update the tutorial's totalReward
    await db.execute(`
      UPDATE "tutorials"
      SET "totalReward" = (
        SELECT COALESCE(SUM("stepReward"), 0)
        FROM "tutorial_steps"
        WHERE "tutorialId" = ${tutorialId}
      )
      WHERE "id" = ${tutorialId}
    `);

    res.json(updatedStep);
  } catch (error) {
    console.error('Error updating tutorial step:', error);
    // Provide more detailed error information
    let errorMessage = 'Failed to update tutorial step';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    res.status(500).json({ error: errorMessage });
  }
});

// Delete a tutorial step
router.delete('/:tutorialId/steps/:stepId', async (req, res) => {
  try {
    const tutorialId = Number(req.params.tutorialId);
    const stepId = Number(req.params.stepId);
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin' || req.user?.isAdmin;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!isAdmin) {
      return res.status(403).json({ error: 'Admin permission required' });
    }

    console.log(`Attempting to delete tutorial step with ID: ${stepId} from tutorial ${tutorialId}`);

    // Check if step exists using raw SQL
    const { rows: existingSteps } = await db.execute(`
      SELECT * FROM tutorial_steps
      WHERE id = ${stepId} AND "tutorialId" = ${tutorialId}
    `);

    if (existingSteps.length === 0) {
      return res.status(404).json({ error: 'Tutorial step not found' });
    }

    console.log(`Step found, beginning deletion process`);

    // CRITICAL FIX: First update any user_tutorial_progress records that reference this step
    // This fixes the foreign key constraint violation error
    console.log(`Clearing references to step ${stepId} in user_tutorial_progress table`);
    await db.execute(`
      UPDATE user_tutorial_progress
      SET "currentStepId" = NULL
      WHERE "currentStepId" = ${stepId}
    `);
    console.log(`References to step ${stepId} cleared`);

    // Now it's safe to delete the step
    await db.execute(`
      DELETE FROM tutorial_steps
      WHERE id = ${stepId} AND "tutorialId" = ${tutorialId}
    `);
    console.log(`Deleted step ${stepId} from tutorial ${tutorialId}`);

    // Update the tutorial's totalReward
    await db.execute(`
      UPDATE tutorials
      SET "totalReward" = (
        SELECT COALESCE(SUM("stepReward"), 0)
        FROM tutorial_steps
        WHERE "tutorialId" = ${tutorialId}
      )
      WHERE id = ${tutorialId}
    `);
    console.log(`Updated tutorial ${tutorialId} total reward`);

    // Reorder remaining steps
    await db.execute(`
      WITH ordered_steps AS (
        SELECT id, ROW_NUMBER() OVER (ORDER BY "order") as new_order
        FROM tutorial_steps
        WHERE "tutorialId" = ${tutorialId}
      )
      UPDATE tutorial_steps 
      SET "order" = ordered_steps.new_order
      FROM ordered_steps
      WHERE tutorial_steps.id = ordered_steps.id
    `);
    console.log(`Reordered remaining steps for tutorial ${tutorialId}`);

    console.log(`Successfully deleted tutorial step ${stepId} from tutorial ${tutorialId}`);
    res.json({ success: true, message: 'Tutorial step deleted successfully' });
  } catch (error) {
    // Improved error logging
    console.error('Error deleting tutorial step:', error);
    let errorMessage = 'Failed to delete tutorial step';
    if (error instanceof Error) {
      errorMessage = error.message;
    }
    res.status(500).json({ error: errorMessage });
  }
});

export default router;