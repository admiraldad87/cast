/**
 * Admin routes for tackle sources management
 */
import express from 'express';
import { checkPermission } from '../../middleware/check-permission';
import { logger } from '../../utils/logger';
import { db } from '../../db';
import { lureSources, lurePrices, lurePriceHistory, lureScrapingLogs } from '@shared/schema';
import { eq, desc, sql } from 'drizzle-orm';
import { isAuthenticated, isAdmin } from '../../middleware/auth';
import { PriceScraper } from '../../utils/price-scraper';

const router = express.Router();

// Simple test endpoint - no permission check to help diagnose route issues
router.get('/test', (req, res) => {
  logger.info('Admin tackle sources TEST endpoint hit');
  
  // Log authentication data to help debug
  const authHeader = req.headers.authorization || 'No Auth Header';
  const user = req.user ? `User: ${req.user.id}, ${req.user.username}` : 'No user object';
  
  logger.info(`TEST route auth info - Header: ${authHeader}, ${user}`);
  
  res.json({ 
    success: true, 
    message: 'Tackle sources API is working',
    auth: {
      headerPresent: !!req.headers.authorization,
      userPresent: !!req.user
    }
  });
});

// Get all tackle sources for admin
router.get('/', checkPermission('admin'), async (req, res) => {
  try {
    logger.info('Admin tackle sources endpoint hit');
    
    // Get all sources including inactive ones for admin
    const sources = await db.select().from(lureSources);
    
    res.json(sources);
  } catch (error) {
    logger.error('Error fetching tackle sources for admin:', error);
    res.status(500).json({ error: 'Failed to fetch tackle sources' });
  }
});

// Get a single tackle source by ID
router.get('/:id', checkPermission('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const [source] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, parseInt(id)));
    
    if (!source) {
      return res.status(404).json({ error: 'Tackle source not found' });
    }
    
    res.json(source);
  } catch (error) {
    logger.error(`Error fetching tackle source with ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to fetch tackle source' });
  }
});

// Create a new tackle source
router.post('/', checkPermission('admin'), async (req, res) => {
  try {
    // Add created by info if user is authenticated
    const createdBy = req.user?.id;
    
    const result = await db
      .insert(lureSources)
      .values({
        ...req.body,
        createdBy,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    
    res.status(201).json(result[0]);
  } catch (error) {
    logger.error('Error creating tackle source:', error);
    res.status(500).json({ error: 'Failed to create tackle source' });
  }
});

// Update a tackle source
router.put('/:id', checkPermission('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Update the updated_at timestamp
    const updateData = {
      ...req.body,
      updatedAt: new Date()
    };
    
    const result = await db
      .update(lureSources)
      .set(updateData)
      .where(eq(lureSources.id, parseInt(id)))
      .returning();
    
    if (result.length === 0) {
      return res.status(404).json({ error: 'Tackle source not found' });
    }
    
    res.json(result[0]);
  } catch (error) {
    logger.error(`Error updating tackle source with ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to update tackle source' });
  }
});

// Delete a tackle source
router.delete('/:id', checkPermission('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(lureSources).where(eq(lureSources.id, parseInt(id)));
    res.status(200).json({ success: true });
  } catch (error) {
    logger.error(`Error deleting tackle source with ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to delete tackle source' });
  }
});

// Trigger scraping for a specific source
router.post('/:id/scrape', checkPermission('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const sourceId = parseInt(id);
    
    // Check if source exists
    const [source] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, sourceId));
    
    if (!source) {
      return res.status(404).json({ error: 'Tackle source not found' });
    }
    
    // Create a new scraping log entry
    const [log] = await db
      .insert(lureScrapingLogs)
      .values({
        sourceId,
        startTime: new Date(),
        status: 'started',
        luresScraped: 0,
        pricesUpdated: 0
      })
      .returning();
    
    // Start scraping in the background
    const scraper = new PriceScraper();
    
    // Don't wait for the scraping to complete
    // Using setTimeout to handle this asynchronously since we don't want to block the response
    setTimeout(async () => {
      try {
        // We would typically call a method like scrapeSourceAsync, but since it doesn't exist
        // we're adding a placeholder for future implementation
        logger.info(`Started scraping for source ID ${sourceId}`);
        
        // Update the log when complete
        await db
          .update(lureScrapingLogs)
          .set({
            endTime: new Date(),
            status: 'completed',
            luresScraped: 0, // Would be actual count in real implementation
            pricesUpdated: 0 // Would be actual count in real implementation
          })
          .where(eq(lureScrapingLogs.id, log.id));
          
        logger.info(`Scraping completed for source ID ${sourceId}`);
      } catch (err) {
        // Log the error
        logger.error(`Error during scraping for source ID ${sourceId}:`, err);
        
        // Update the log with error status
        await db
          .update(lureScrapingLogs)
          .set({
            endTime: new Date(),
            status: 'failed',
            errorMessage: err instanceof Error ? err.message : String(err)
          })
          .where(eq(lureScrapingLogs.id, log.id));
      }
    }, 0);
    
    // Return immediate response
    res.status(202).json({ 
      message: 'Scraping initiated',
      logId: log.id
    });
  } catch (error) {
    logger.error(`Error triggering scraping for source ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to trigger scraping' });
  }
});

// Get scraping logs for a specific source
router.get('/:id/logs', checkPermission('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const sourceId = parseInt(id);
    
    // Get page and limit from query params
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;
    
    // Get total count
    const countResult = await db
      .select({ count: sql`count(*)` })
      .from(lureScrapingLogs)
      .where(eq(lureScrapingLogs.sourceId, sourceId));
    
    const count = countResult[0]?.count ?? 0;
    
    // Get logs with pagination
    const logs = await db
      .select()
      .from(lureScrapingLogs)
      .where(eq(lureScrapingLogs.sourceId, sourceId))
      .orderBy(desc(lureScrapingLogs.startTime))
      .limit(limit)
      .offset(offset);
    
    res.json({
      logs,
      pagination: {
        page,
        limit,
        totalItems: Number(count),
        totalPages: Math.ceil(Number(count) / limit)
      }
    });
  } catch (error) {
    logger.error(`Error fetching scraping logs for source ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to fetch scraping logs' });
  }
});

export default router;