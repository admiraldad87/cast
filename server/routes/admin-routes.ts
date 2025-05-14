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
/*
router.get('/api/admin/lures', checkPermission('admin'), async (req, res) => {
  try {
    console.log('Admin lures endpoint hit, checking authentication...');

    // Get all lures with detailed information for admin
    const allLures = await db.select().from(lures);
    
    if (allLures.length === 0) {
      console.log('No lures found in database');
      return res.status(200).json([]);
    }
    
    console.log(`Found ${allLures.length} lures to return`);
    
    // Get categories and brands
    const categories = await db.select().from(lureCategories);
    const brands = await db.select().from(lureBrands);
    
    // Get lure IDs
    const lureIds = allLures.map(lure => lure.id);
    
    // Get review stats for all lures
    const reviewStats = await db
      .select({
        lureId: lureReviews.lureId,
        reviewCount: count(),
        averageRating: sql`AVG(${lureReviews.rating})`,
      })
      .from(lureReviews)
      .where(inArray(lureReviews.lureId, lureIds))
      .groupBy(lureReviews.lureId);
    
    // Get images for all lures
    const images = await db
      .select()
      .from(lureImages)
      .where(inArray(lureImages.lureId, lureIds));
*/
    
/*
    // Map lures with additional information
    const luresWithDetails = allLures.map(lure => {
      const category = categories.find(c => c.id === lure.categoryId);
      const brand = brands.find(b => b.id === lure.brandId);
      const stats = reviewStats.find(s => s.lureId === lure.id);
      const lureImages = images.filter(img => img.lureId === lure.id);
      
      // Find primary image
      const primaryImage = lureImages.find(img => img.isPrimary);
      const featuredImage = primaryImage ? 
        primaryImage.imageUrl : 
        (lureImages.length > 0 ? lureImages[0].imageUrl : null);
      
      return {
        ...lure,
        categoryName: category?.name || null,
        brandName: brand?.name || null,
        reviewCount: stats?.reviewCount || 0,
        averageRating: stats?.averageRating || 0,
        featuredImage,
      };
    });
    
    res.status(200).json(luresWithDetails);
  } catch (error) {
    console.error('Error fetching lures for admin:', error);
    res.status(500).json({ error: 'Failed to fetch lures' });
  }
});
*/

export default router;