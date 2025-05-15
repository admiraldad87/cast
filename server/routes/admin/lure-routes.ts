/**
 * Admin routes for lure management
 */
import express from 'express';
import { checkPermission } from '../../middleware/check-permission';
import { logger } from '../../utils/logger';
import { db } from '../../db';
import { 
  lures, 
  lureCategories, 
  lureBrands, 
  lureReviews, 
  lureImages,
  lureSources,
  lurePrices,
  lurePriceHistory,
  lureScrapingLogs,
  lureClickTracking
} from '@shared/schema';
import { sql, count, eq, asc, desc, inArray, and, gte, lte } from "drizzle-orm";
import { isAuthenticated, isAdmin } from '../../middleware/auth';
import { PriceScraper } from '../../utils/price-scraper';

const router = express.Router();

// Get all lures for admin
router.get('/lures', checkPermission('admin'), async (req, res) => {
  try {
    logger.info('Admin lures endpoint hit');
    
    // Get all lures with simplified information
    const allLures = await db.select().from(lures).limit(100);
    
    if (allLures.length === 0) {
      logger.info('No lures found in database');
      return res.status(200).json([]);
    }
    
    logger.info(`Found ${allLures.length} lures to return`);
    
    // Return data
    return res.status(200).json(allLures);
  } catch (error) {
    logger.error('Error fetching lures for admin:', error);
    res.status(500).json({ error: 'Failed to fetch lures' });
  }
});

// Get all lure sources for admin
router.get('/lure-sources', checkPermission('admin'), async (req, res) => {
  try {
    logger.info('Admin lure sources endpoint hit at path: /lure-sources');
    console.log('Admin lure sources endpoint hit at path: /lure-sources');
    
    // Get all sources including inactive ones for admin
    const sources = await db.select().from(lureSources);
    
    console.log(`Found ${sources.length} lure sources to return`);
    res.json(sources);
  } catch (error) {
    logger.error('Error fetching lure sources for admin:', error);
    console.error('Error fetching lure sources for admin:', error);
    res.status(500).json({ error: 'Failed to fetch lure sources' });
  }
});

// Create a new lure source
router.post('/lure-sources', checkPermission('admin'), async (req, res) => {
  try {
    const result = await db.insert(lureSources).values(req.body).returning();
    res.status(201).json(result[0]);
  } catch (error) {
    logger.error('Error creating lure source:', error);
    res.status(500).json({ error: 'Failed to create lure source' });
  }
});

// Update a lure source
router.put('/lure-sources/:id', checkPermission('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.update(lureSources)
      .set(req.body)
      .where(eq(lureSources.id, parseInt(id)))
      .returning();
    
    if (result.length === 0) {
      return res.status(404).json({ error: 'Lure source not found' });
    }
    
    res.json(result[0]);
  } catch (error) {
    logger.error('Error updating lure source:', error);
    res.status(500).json({ error: 'Failed to update lure source' });
  }
});

// Delete a lure source
router.delete('/lure-sources/:id', checkPermission('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    await db.delete(lureSources).where(eq(lureSources.id, parseInt(id)));
    res.status(200).json({ success: true });
  } catch (error) {
    logger.error('Error deleting lure source:', error);
    res.status(500).json({ error: 'Failed to delete lure source' });
  }
});

// Trigger scraping for a source
router.post('/lure-sources/:id/scrape', checkPermission('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    const [source] = await db.select().from(lureSources).where(eq(lureSources.id, parseInt(id)));
    
    if (!source) {
      return res.status(404).json({ error: 'Lure source not found' });
    }
    
    // Create a new scraping log entry
    const [logEntry] = await db.insert(lureScrapingLogs).values({
      sourceId: source.id,
      startTime: new Date(),
      status: 'started',
      luresScraped: 0,
      pricesUpdated: 0
    }).returning();
    
    // In a real implementation, you would start a background job here
    // For this example, we'll just return success
    
    res.status(200).json({ 
      success: true, 
      jobId: logEntry.id,
      sourceName: source.name
    });
  } catch (error) {
    logger.error('Error triggering scraping:', error);
    res.status(500).json({ error: 'Failed to trigger scraping' });
  }
});

// Get scraping logs
router.get('/scraping-logs', checkPermission('admin'), async (req, res) => {
  try {
    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const offset = (pageNum - 1) * limitNum;
    
    // Get total count
    const [countResult] = await db.select({
      count: sql`count(*)`
    }).from(lureScrapingLogs);
    
    const totalItems = parseInt(countResult.count as string);
    const totalPages = Math.ceil(totalItems / limitNum);
    
    // Get logs with pagination
    const logs = await db.select({
      id: lureScrapingLogs.id,
      sourceId: lureScrapingLogs.sourceId,
      sourceName: lureSources.name,
      startTime: lureScrapingLogs.startTime,
      endTime: lureScrapingLogs.endTime,
      status: lureScrapingLogs.status,
      luresScraped: lureScrapingLogs.luresScraped,
      pricesUpdated: lureScrapingLogs.pricesUpdated,
      errorMessage: lureScrapingLogs.errorMessage
    })
    .from(lureScrapingLogs)
    .leftJoin(lureSources, eq(lureScrapingLogs.sourceId, lureSources.id))
    .orderBy(desc(lureScrapingLogs.startTime))
    .limit(limitNum)
    .offset(offset);
    
    res.json({
      logs,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalItems,
        totalPages
      }
    });
  } catch (error) {
    logger.error('Error fetching scraping logs:', error);
    res.status(500).json({ error: 'Failed to fetch scraping logs' });
  }
});

// Get scraping log details
router.get('/scraping-logs/:id', checkPermission('admin'), async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get the log entry
    const [log] = await db.select().from(lureScrapingLogs).where(eq(lureScrapingLogs.id, parseInt(id)));
    
    if (!log) {
      return res.status(404).json({ error: 'Scraping log not found' });
    }
    
    // Get the source
    const [source] = await db.select().from(lureSources).where(eq(lureSources.id, log.sourceId));
    
    // In a real implementation, you would fetch detailed log data here
    // For this example, we'll just return the log entry
    
    res.json({
      ...log,
      source,
      logDetails: [] // Placeholder for detailed log data
    });
  } catch (error) {
    logger.error('Error fetching scraping log details:', error);
    res.status(500).json({ error: 'Failed to fetch scraping log details' });
  }
});

// Get lure analytics data
router.get('/lure-analytics', checkPermission('admin'), async (req, res) => {
  try {
    logger.info('Admin lure analytics endpoint hit');
    
    // Get date range from query params or default to last 30 days
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();
    
    // Get overall view statistics
    const [viewStats] = await db.select({
      totalViews: sql`sum(${lures.viewCount})`,
      avgViews: sql`avg(${lures.viewCount})`,
      maxViews: sql`max(${lures.viewCount})`
    }).from(lures);
    
    // Get click tracking data for date range
    const clickData = await db.select({
      date: sql`date_trunc('day', ${lureClickTracking.createdAt})`,
      count: sql`count(*)`
    })
    .from(lureClickTracking)
    .where(
      and(
        gte(lureClickTracking.createdAt, start),
        lte(lureClickTracking.createdAt, end)
      )
    )
    .groupBy(sql`date_trunc('day', ${lureClickTracking.createdAt})`)
    .orderBy(sql`date_trunc('day', ${lureClickTracking.createdAt})`);
    
    // Get top viewed lures
    const topLures = await db.select({
      id: lures.id,
      name: lures.name,
      slug: lures.slug,
      viewCount: lures.viewCount,
      price: lures.price
    })
    .from(lures)
    .orderBy(desc(lures.viewCount))
    .limit(10);
    
    // Get top clicked sources
    const topSources = await db.select({
      sourceId: lureClickTracking.sourceId,
      sourceName: lureSources.name,
      count: sql`count(*)`
    })
    .from(lureClickTracking)
    .leftJoin(lureSources, eq(lureClickTracking.sourceId, lureSources.id))
    .groupBy(lureClickTracking.sourceId, lureSources.name)
    .orderBy(desc(sql`count(*)`))
    .limit(10);
    
    res.json({
      viewStats,
      clickData,
      topLures,
      topSources
    });
  } catch (error) {
    logger.error('Error fetching lure analytics:', error);
    res.status(500).json({ error: 'Failed to fetch lure analytics' });
  }
});

export default router;