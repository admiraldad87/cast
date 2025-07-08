/**
 * Admin routes for specialized operations
 */
import express from 'express';
import { checkPermission } from '../middleware/check-permission';
import { exec } from 'child_process';
import { logger } from '../utils/logger';
import { db } from '../db';
import { lures, lureCategories, lureBrands, lureReviews, lureImages } from '@shared/schema';
import { sql, count, eq, asc, desc, inArray } from "drizzle-orm";

const router = express.Router();

// Admin-only route to import USGS creek data
router.post('/api/admin/import-usgs-creeks', checkPermission('admin'), async (req, res) => {
  try {
    const { states } = req.body;
    
    logger.info(`Starting USGS creek import process for states: ${states ? states.join(', ') : 'ALL'}`);
    
    // Start the import process in the background
    const importProcess = exec('npx tsx scripts/import-usgs-creeks.ts', (error, stdout, stderr) => {
      if (error) {
        logger.error(`Import process error: ${error.message}`);
        return;
      }
      
      if (stderr) {
        logger.error(`Import process stderr: ${stderr}`);
      }
      
      logger.info(`Import process completed with output: ${stdout}`);
    });
    
    // Log real-time output from the import process
    importProcess.stdout?.on('data', (data) => {
      logger.info(`Import process output: ${data.toString().trim()}`);
    });
    
    importProcess.stderr?.on('data', (data) => {
      logger.warn(`Import process stderr: ${data.toString().trim()}`);
    });
    
    // Return success immediately, since the process runs in the background
    res.json({ 
      success: true, 
      message: 'USGS creek import process started',
      details: 'The import process is running in the background and may take several minutes to complete'
    });
  } catch (error) {
    logger.error('Error starting USGS creek import process:', error);
    res.status(500).json({ error: 'Failed to start the import process' });
  }
});

// Status check endpoint for long-running processes
router.get('/api/admin/job-status/:jobId', checkPermission('admin'), async (req, res) => {
  try {
    const { jobId } = req.params;
    
    // In a real implementation, we would check the status of a job in a job queue
    // For this example, we'll just return a simulated status
    
    res.json({
      jobId,
      status: 'running',
      progress: 50,
      message: 'Import in progress'
    });
  } catch (error) {
    logger.error(`Error checking job status for job ${req.params.jobId}:`, error);
    res.status(500).json({ error: 'Failed to check job status' });
  }
});

// DEPRECATED: Admin endpoint for lure management 
// This route is now handled by the dedicated admin lure routes controller
// in server/routes/admin/lure-routes.ts, registered at '/api/admin'
// The route has been commented out to avoid duplication, but keeping the
// reference here for documentation purposes.
/**
 * Original route - REPLACED by dedicated controller
 * 
 * router.get('/api/admin/lures', checkPermission('admin'), async (req, res) => {
 *   // Get all lures with detailed information for admin
 *   // This route is now handled in server/routes/admin/lure-routes.ts
 * });
 */

export default router;