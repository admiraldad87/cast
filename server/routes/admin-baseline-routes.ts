/**
 * Admin Baseline Management Routes
 * 
 * Provides admin endpoints to fix missing baseline data
 */

import { Router } from 'express';
import { fixMissingBaselines, calculateCreekBaselines } from '../utils/baseline-calculator.js';
import { db } from '../../db/index.js';
import { creeks } from '../../shared/schema.js';
import { eq } from 'drizzle-orm';

const router = Router();

/**
 * GET /api/admin/baselines/status
 * Check baseline data coverage
 */
router.get('/status', async (req, res) => {
  try {
    const stats = await db
      .select({
        totalCreeks: db.selectCountFrom(creeks).where(eq(creeks.active, true)),
        hasDepthBaseline: db.selectCountFrom(creeks).where(eq(creeks.active, true)),
        hasFlowBaseline: db.selectCountFrom(creeks).where(eq(creeks.active, true))
      })
      .from(creeks);

    // Get actual counts properly
    const totalResult = await db.select().from(creeks).where(eq(creeks.active, true));
    const depthResult = await db.select().from(creeks).where(eq(creeks.active, true));
    const flowResult = await db.select().from(creeks).where(eq(creeks.active, true));

    const total = totalResult.length;
    const hasDepth = depthResult.filter(c => c.baselineDepth !== null).length;
    const hasFlow = flowResult.filter(c => c.baselineFlow !== null).length;

    const missingDepth = total - hasDepth;
    const missingFlow = total - hasFlow;

    res.json({
      success: true,
      statistics: {
        totalActiveCreeks: total,
        hasDepthBaseline: hasDepth,
        hasFlowBaseline: hasFlow,
        missingDepthBaseline: missingDepth,
        missingFlowBaseline: missingFlow,
        coveragePercentage: {
          depth: Math.round((hasDepth / total) * 100),
          flow: Math.round((hasFlow / total) * 100)
        }
      }
    });

  } catch (error) {
    console.error('Error checking baseline status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check baseline status'
    });
  }
});

/**
 * POST /api/admin/baselines/repair
 * Fix missing baseline data for all creeks
 */
router.post('/repair', async (req, res) => {
  try {
    const { batchSize = 5, dryRun = false } = req.body;

    if (dryRun) {
      // Just check what would be processed
      const allCreeks = await db.select().from(creeks).where(eq(creeks.active, true));
      const needsRepair = allCreeks.filter(creek => 
        creek.baselineDepth === null || creek.baselineFlow === null
      );

      res.json({
        success: true,
        dryRun: true,
        wouldProcess: needsRepair.length,
        estimatedTime: `${Math.ceil(needsRepair.length / batchSize * 1.5)} minutes`,
        creeks: needsRepair.map(creek => ({
          id: creek.id,
          usgsId: creek.usgsId,
          name: creek.name,
          missingDepth: creek.baselineDepth === null,
          missingFlow: creek.baselineFlow === null
        }))
      });
      return;
    }

    // Start the repair process
    console.log('🚀 Admin initiated baseline repair process');
    
    // Run in background and return immediately
    const repairPromise = fixMissingBaselines(batchSize);
    
    res.json({
      success: true,
      message: 'Baseline repair process started',
      note: 'This will run in the background. Check server logs for progress.'
    });

    // Log results when complete (don't await)
    repairPromise
      .then(results => {
        console.log('🎉 Baseline repair completed:', results);
      })
      .catch(error => {
        console.error('💥 Baseline repair failed:', error);
      });

  } catch (error) {
    console.error('Error starting baseline repair:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start baseline repair process'
    });
  }
});

/**
 * POST /api/admin/baselines/creek/:id
 * Calculate baseline for a specific creek
 */
router.post('/creek/:id', async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    
    // Get creek info
    const creek = await db.select().from(creeks).where(eq(creeks.id, creekId)).limit(1);
    
    if (creek.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Creek not found'
      });
    }

    const result = await calculateCreekBaselines(creekId, creek[0].usgsId);
    
    res.json({
      success: true,
      creek: {
        id: creekId,
        usgsId: creek[0].usgsId,
        name: creek[0].name
      },
      result
    });

  } catch (error) {
    console.error('Error calculating creek baseline:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate creek baseline'
    });
  }
});

export default router;