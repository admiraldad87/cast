import express from 'express';
import { db } from '../db';
import { 
  lures, 
  lureSources, 
  lurePrices, 
  lurePriceHistory, 
  userPriceAlerts, 
  lureScrapingLogs
} from '@shared/schema';
import { eq, and, desc, asc, sql, InferModel } from 'drizzle-orm';
import { z } from 'zod';
import { isAuthenticated, isAdmin } from '../middleware/auth';
import { PriceScraper } from '../utils/price-scraper';

const router = express.Router();

// Get all lure sources
router.get('/sources', async (req, res) => {
  try {
    const sources = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.isActive, true));
    
    res.json(sources);
  } catch (error) {
    console.error('Error fetching lure sources:', error);
    res.status(500).json({ error: 'Failed to fetch lure sources' });
  }
});

// Get best prices for a specific lure
router.get('/lures/:lureId/prices', async (req, res) => {
  try {
    const lureId = parseInt(req.params.lureId);
    if (isNaN(lureId)) {
      return res.status(400).json({ error: 'Invalid lure ID' });
    }
    
    // Get the lure details
    const [lureDetails] = await db
      .select()
      .from(lures)
      .where(eq(lures.id, lureId));
    
    if (!lureDetails) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    // Get all current prices from different sources
    const prices = await db
      .select({
        price: lurePrices.price,
        url: lurePrices.url,
        inStock: lurePrices.inStock,
        lastCheckedAt: lurePrices.lastCheckedAt,
        lowestPriceEver: lurePrices.lowestPriceEver,
        sourceId: lurePrices.sourceId,
        sourceName: lureSources.name,
        sourceLogo: lureSources.logoUrl
      })
      .from(lurePrices)
      .innerJoin(lureSources, eq(lurePrices.sourceId, lureSources.id))
      .where(eq(lurePrices.lureId, lureId))
      .orderBy(asc(lurePrices.price));
    
    // Get price history
    const history = await db
      .select({
        price: lurePriceHistory.price,
        recordedAt: lurePriceHistory.recordedAt,
        inStock: lurePriceHistory.inStock,
        sourceId: lurePriceHistory.sourceId,
        sourceName: lureSources.name
      })
      .from(lurePriceHistory)
      .innerJoin(lureSources, eq(lurePriceHistory.sourceId, lureSources.id))
      .where(eq(lurePriceHistory.lureId, lureId))
      .orderBy(desc(lurePriceHistory.recordedAt))
      .limit(100); // Limit to most recent 100 records
    
    // Calculate the lowest price ever
    const lowestPrice = prices.length > 0 
      ? prices.reduce((min, p) => (p.price < min ? p.price : min), prices[0].price)
      : null;
    
    // Calculate the highest price ever
    const highestPrice = prices.length > 0 && history.length > 0
      ? Math.max(
          ...prices.map(p => Number(p.price)),
          ...history.map(h => Number(h.price))
        )
      : null;
    
    // Group price history by source for charting
    const historyBySource: Record<string, Array<{ date: string, price: number }>> = {};
    
    history.forEach(record => {
      const sourceName = record.sourceName;
      if (!historyBySource[sourceName]) {
        historyBySource[sourceName] = [];
      }
      
      historyBySource[sourceName].push({
        date: record.recordedAt.toISOString(),
        price: Number(record.price)
      });
    });
    
    // Sort each source's history by date
    Object.keys(historyBySource).forEach(source => {
      historyBySource[source].sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
    });
    
    res.json({
      lure: lureDetails,
      prices,
      currentLowestPrice: prices.length > 0 ? prices[0] : null,
      lowestPriceEver: lowestPrice,
      highestPriceEver: highestPrice,
      priceHistory: history,
      historyBySource
    });
  } catch (error) {
    console.error(`Error fetching prices for lure ${req.params.lureId}:`, error);
    res.status(500).json({ error: 'Failed to fetch lure prices' });
  }
});

// Get user price alerts
router.get('/alerts', isAuthenticated, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    const alerts = await db
      .select({
        id: userPriceAlerts.id,
        targetPrice: userPriceAlerts.targetPrice,
        isActive: userPriceAlerts.isActive,
        createdAt: userPriceAlerts.createdAt,
        lastTriggeredAt: userPriceAlerts.lastTriggeredAt,
        lureId: userPriceAlerts.lureId,
        lureName: lures.name,
        lureImage: lures.imageUrl,
        emailAlert: userPriceAlerts.emailAlert,
        smsAlert: userPriceAlerts.smsAlert,
        pushAlert: userPriceAlerts.pushAlert,
        anySource: userPriceAlerts.anySource,
        specificSourceId: userPriceAlerts.specificSourceId,
        sourceName: lureSources.name
      })
      .from(userPriceAlerts)
      .innerJoin(lures, eq(userPriceAlerts.lureId, lures.id))
      .leftJoin(lureSources, eq(userPriceAlerts.specificSourceId, lureSources.id))
      .where(eq(userPriceAlerts.userId, userId))
      .orderBy(desc(userPriceAlerts.createdAt));
    
    // Get current prices for these lures
    const lureIds = [...new Set(alerts.map(alert => alert.lureId))];
    
    const currentPrices = await db
      .select({
        lureId: lurePrices.lureId,
        bestPrice: sql<number>`MIN(${lurePrices.price})`,
        sourceCount: sql<number>`COUNT(DISTINCT ${lurePrices.sourceId})`
      })
      .from(lurePrices)
      .where(sql`${lurePrices.lureId} IN (${lureIds.join(',')})`)
      .groupBy(lurePrices.lureId);
    
    // Create a map of lure prices for easy lookup
    const priceMap: Record<number, { bestPrice: number, sourceCount: number }> = {};
    currentPrices.forEach(p => {
      priceMap[p.lureId] = { 
        bestPrice: p.bestPrice, 
        sourceCount: p.sourceCount 
      };
    });
    
    // Add current price info to each alert
    const alertsWithPrices = alerts.map(alert => ({
      ...alert,
      currentBestPrice: priceMap[alert.lureId]?.bestPrice || null,
      sourceCount: priceMap[alert.lureId]?.sourceCount || 0,
      priceReached: priceMap[alert.lureId]?.bestPrice <= alert.targetPrice
    }));
    
    res.json(alertsWithPrices);
  } catch (error) {
    console.error('Error fetching user price alerts:', error);
    res.status(500).json({ error: 'Failed to fetch price alerts' });
  }
});

// Create a new price alert
router.post('/alerts', isAuthenticated, async (req, res) => {
  try {
    const userId = req.user!.id;
    
    // Validate request body
    const schema = z.object({
      lureId: z.number(),
      targetPrice: z.number().min(0.01),
      emailAlert: z.boolean().optional().default(true),
      smsAlert: z.boolean().optional().default(false),
      pushAlert: z.boolean().optional().default(true),
      anySource: z.boolean().optional().default(true),
      specificSourceId: z.number().optional()
    });
    
    const validation = schema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Invalid request data', 
        details: validation.error.issues 
      });
    }
    
    const data = validation.data;
    
    // Check if lure exists
    const [lure] = await db
      .select()
      .from(lures)
      .where(eq(lures.id, data.lureId));
    
    if (!lure) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    // Check if source exists if specific source is requested
    if (!data.anySource && data.specificSourceId) {
      const [source] = await db
        .select()
        .from(lureSources)
        .where(eq(lureSources.id, data.specificSourceId));
      
      if (!source) {
        return res.status(404).json({ error: 'Source not found' });
      }
    }
    
    // Check if alert already exists
    const existingAlerts = await db
      .select()
      .from(userPriceAlerts)
      .where(
        and(
          eq(userPriceAlerts.userId, userId),
          eq(userPriceAlerts.lureId, data.lureId)
        )
      );
    
    if (existingAlerts.length > 0) {
      // Update existing alert
      const [updated] = await db
        .update(userPriceAlerts)
        .set({
          targetPrice: data.targetPrice,
          emailAlert: data.emailAlert,
          smsAlert: data.smsAlert,
          pushAlert: data.pushAlert,
          anySource: data.anySource,
          specificSourceId: data.anySource ? null : data.specificSourceId,
          isActive: true,
          updatedAt: new Date()
        })
        .where(eq(userPriceAlerts.id, existingAlerts[0].id))
        .returning();
      
      return res.json({
        ...updated,
        message: 'Price alert updated successfully'
      });
    }
    
    // Create new alert
    const [newAlert] = await db
      .insert(userPriceAlerts)
      .values({
        userId,
        lureId: data.lureId,
        targetPrice: data.targetPrice,
        emailAlert: data.emailAlert,
        smsAlert: data.smsAlert,
        pushAlert: data.pushAlert,
        anySource: data.anySource,
        specificSourceId: data.anySource ? null : data.specificSourceId,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    
    res.status(201).json({
      ...newAlert,
      message: 'Price alert created successfully'
    });
  } catch (error) {
    console.error('Error creating price alert:', error);
    res.status(500).json({ error: 'Failed to create price alert' });
  }
});

// Update a price alert
router.put('/alerts/:id', isAuthenticated, async (req, res) => {
  try {
    const userId = req.user!.id;
    const alertId = parseInt(req.params.id);
    
    if (isNaN(alertId)) {
      return res.status(400).json({ error: 'Invalid alert ID' });
    }
    
    // Validate request body
    const schema = z.object({
      targetPrice: z.number().min(0.01).optional(),
      isActive: z.boolean().optional(),
      emailAlert: z.boolean().optional(),
      smsAlert: z.boolean().optional(),
      pushAlert: z.boolean().optional(),
      anySource: z.boolean().optional(),
      specificSourceId: z.number().optional()
    });
    
    const validation = schema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: 'Invalid request data', 
        details: validation.error.issues 
      });
    }
    
    const data = validation.data;
    
    // Check if alert exists and belongs to user
    const [alert] = await db
      .select()
      .from(userPriceAlerts)
      .where(
        and(
          eq(userPriceAlerts.id, alertId),
          eq(userPriceAlerts.userId, userId)
        )
      );
    
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found or unauthorized' });
    }
    
    // Check if source exists if specific source is requested
    if (data.anySource === false && data.specificSourceId) {
      const [source] = await db
        .select()
        .from(lureSources)
        .where(eq(lureSources.id, data.specificSourceId));
      
      if (!source) {
        return res.status(404).json({ error: 'Source not found' });
      }
    }
    
    // Update alert
    const [updated] = await db
      .update(userPriceAlerts)
      .set({
        ...data,
        specificSourceId: data.anySource ? null : data.specificSourceId || alert.specificSourceId,
        updatedAt: new Date()
      })
      .where(eq(userPriceAlerts.id, alertId))
      .returning();
    
    res.json({
      ...updated,
      message: 'Price alert updated successfully'
    });
  } catch (error) {
    console.error(`Error updating price alert ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to update price alert' });
  }
});

// Delete a price alert
router.delete('/alerts/:id', isAuthenticated, async (req, res) => {
  try {
    const userId = req.user!.id;
    const alertId = parseInt(req.params.id);
    
    if (isNaN(alertId)) {
      return res.status(400).json({ error: 'Invalid alert ID' });
    }
    
    // Check if alert exists and belongs to user
    const [alert] = await db
      .select()
      .from(userPriceAlerts)
      .where(
        and(
          eq(userPriceAlerts.id, alertId),
          eq(userPriceAlerts.userId, userId)
        )
      );
    
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found or unauthorized' });
    }
    
    // Delete alert
    await db
      .delete(userPriceAlerts)
      .where(eq(userPriceAlerts.id, alertId));
    
    res.json({ message: 'Price alert deleted successfully' });
  } catch (error) {
    console.error(`Error deleting price alert ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to delete price alert' });
  }
});

// ADMIN ROUTES

// Get all sources (including inactive)
router.get('/admin/sources', isAdmin, async (req, res) => {
  try {
    const sources = await db
      .select()
      .from(lureSources)
      .orderBy(asc(lureSources.name));
    
    res.json(sources);
  } catch (error) {
    console.error('Error fetching lure sources:', error);
    res.status(500).json({ error: 'Failed to fetch lure sources' });
  }
});

// Create a new source
router.post('/admin/sources', isAdmin, async (req, res) => {
  try {
    // Validate request body
    const schema = z.object({
      name: z.string().min(1),
      url: z.string().url(),
      logoUrl: z.string().url().optional(),
      description: z.string().optional(),
      apiKey: z.string().optional(),
      apiEndpoint: z.string().optional(),
      affiliation: z.boolean().optional(),
      affiliateCode: z.string().optional(),
      parseInstructions: z.record(z.any()).optional(),
      scrapingFrequencyHours: z.number().int().min(1).optional()
    });
    
    const validation = schema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validation.error.issues
      });
    }
    
    const data = validation.data;
    
    // Create source
    const [newSource] = await db
      .insert(lureSources)
      .values({
        ...data,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: req.user!.id
      })
      .returning();
    
    res.status(201).json({
      ...newSource,
      message: 'Source created successfully'
    });
  } catch (error) {
    console.error('Error creating lure source:', error);
    res.status(500).json({ error: 'Failed to create lure source' });
  }
});

// Update a source
router.put('/admin/sources/:id', isAdmin, async (req, res) => {
  try {
    const sourceId = parseInt(req.params.id);
    
    if (isNaN(sourceId)) {
      return res.status(400).json({ error: 'Invalid source ID' });
    }
    
    // Validate request body
    const schema = z.object({
      name: z.string().min(1).optional(),
      url: z.string().url().optional(),
      logoUrl: z.string().url().optional(),
      description: z.string().optional(),
      isActive: z.boolean().optional(),
      apiKey: z.string().optional(),
      apiEndpoint: z.string().url().optional(),
      affiliation: z.boolean().optional(),
      affiliateCode: z.string().optional(),
      parseInstructions: z.record(z.any()).optional(),
      scrapingFrequencyHours: z.number().int().min(1).optional()
    });
    
    const validation = schema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validation.error.issues
      });
    }
    
    const data = validation.data;
    
    // Update source
    const [updated] = await db
      .update(lureSources)
      .set({
        ...data,
        updatedAt: new Date()
      })
      .where(eq(lureSources.id, sourceId))
      .returning();
    
    if (!updated) {
      return res.status(404).json({ error: 'Source not found' });
    }
    
    res.json({
      ...updated,
      message: 'Source updated successfully'
    });
  } catch (error) {
    console.error(`Error updating source ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to update source' });
  }
});

// Delete a source
router.delete('/admin/sources/:id', isAdmin, async (req, res) => {
  try {
    const sourceId = parseInt(req.params.id);
    
    if (isNaN(sourceId)) {
      return res.status(400).json({ error: 'Invalid source ID' });
    }
    
    // Check for dependent data
    const prices = await db
      .select()
      .from(lurePrices)
      .where(eq(lurePrices.sourceId, sourceId))
      .limit(1);
    
    if (prices.length > 0) {
      // Instead of deleting, mark as inactive
      await db
        .update(lureSources)
        .set({ 
          isActive: false,
          updatedAt: new Date()
        })
        .where(eq(lureSources.id, sourceId));
      
      return res.json({ 
        message: 'Source has associated price data. Marked as inactive instead of deleting.'
      });
    }
    
    // Delete source
    await db
      .delete(lureSources)
      .where(eq(lureSources.id, sourceId));
    
    res.json({ message: 'Source deleted successfully' });
  } catch (error) {
    console.error(`Error deleting source ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to delete source' });
  }
});

// Get scraping logs
router.get('/admin/scraping-logs', isAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;
    
    const logs = await db
      .select({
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
      .limit(limit)
      .offset(offset);
    
    // Get total count
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(lureScrapingLogs);
    
    res.json({
      logs,
      pagination: {
        page,
        limit,
        totalItems: count,
        totalPages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching scraping logs:', error);
    res.status(500).json({ error: 'Failed to fetch scraping logs' });
  }
});

// Get log details
router.get('/admin/scraping-logs/:id', isAdmin, async (req, res) => {
  try {
    const logId = parseInt(req.params.id);
    
    if (isNaN(logId)) {
      return res.status(400).json({ error: 'Invalid log ID' });
    }
    
    const [log] = await db
      .select()
      .from(lureScrapingLogs)
      .where(eq(lureScrapingLogs.id, logId));
    
    if (!log) {
      return res.status(404).json({ error: 'Log not found' });
    }
    
    // Get source details
    const [source] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, log.sourceId));
    
    res.json({
      ...log,
      source
    });
  } catch (error) {
    console.error(`Error fetching log ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to fetch log details' });
  }
});

// Manually trigger scraping for a source
router.post('/admin/sources/:id/scrape', isAdmin, async (req, res) => {
  try {
    const sourceId = parseInt(req.params.id);
    
    if (isNaN(sourceId)) {
      return res.status(400).json({ error: 'Invalid source ID' });
    }
    
    // Check if source exists
    const [source] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, sourceId));
    
    if (!source) {
      return res.status(404).json({ error: 'Source not found' });
    }
    
    // Trigger scraping in background
    res.json({ 
      message: 'Scraping job started',
      sourceId,
      sourceName: source.name
    });
    
    // Start scraping process without blocking response
    PriceScraper.scrapeSource(sourceId).catch(err => {
      console.error(`Error in background scraping for source ${sourceId}:`, err);
    });
  } catch (error) {
    console.error(`Error triggering scraping for source ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to trigger scraping' });
  }
});

export default router;