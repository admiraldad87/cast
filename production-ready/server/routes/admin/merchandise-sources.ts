import express from 'express';
import { db } from '../../db';
import { eq } from 'drizzle-orm';
import { lureSources, lurePrices } from '@shared/schema';
import { checkIsAdmin } from '../../middleware/auth-middleware';
import { PriceScraper } from '../../utils/price-scraper';
import logger from '../../utils/logger';

const router = express.Router();

// Get all merchandise sources (only admins can access)
router.get('/', checkIsAdmin, async (req, res) => {
  try {
    const sources = await db.select().from(lureSources);
    res.json(sources);
  } catch (error) {
    logger.error('Error fetching merchandise sources:', error);
    res.status(500).json({ error: 'Failed to fetch merchandise sources' });
  }
});

// Get a single merchandise source by ID
router.get('/:id', checkIsAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const [source] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, parseInt(id)));
    
    if (!source) {
      return res.status(404).json({ error: 'Merchandise source not found' });
    }
    
    res.json(source);
  } catch (error) {
    logger.error(`Error fetching merchandise source with ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to fetch merchandise source' });
  }
});

// Create a new merchandise source
router.post('/', checkIsAdmin, async (req, res) => {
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
    logger.error('Error creating merchandise source:', error);
    res.status(500).json({ error: 'Failed to create merchandise source' });
  }
});

// Update a merchandise source
router.put('/:id', checkIsAdmin, async (req, res) => {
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
      return res.status(404).json({ error: 'Merchandise source not found' });
    }
    
    res.json(result[0]);
  } catch (error) {
    logger.error(`Error updating merchandise source with ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to update merchandise source' });
  }
});

// Delete a merchandise source
router.delete('/:id', checkIsAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // First delete any associated prices
    await db.delete(lurePrices).where(eq(lurePrices.sourceId, parseInt(id)));
    
    // Then delete the source
    await db.delete(lureSources).where(eq(lureSources.id, parseInt(id)));
    
    res.status(200).json({ success: true });
  } catch (error) {
    logger.error(`Error deleting merchandise source with ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to delete merchandise source' });
  }
});

// Test price scraping for a source
router.post('/test-scrape', checkIsAdmin, async (req, res) => {
  try {
    const { sourceId, searchTerm } = req.body;
    
    if (!sourceId || !searchTerm) {
      return res.status(400).json({ error: 'Source ID and search term are required' });
    }
    
    // Get the source configuration
    const [source] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, parseInt(sourceId)));
    
    if (!source) {
      return res.status(404).json({ error: 'Merchandise source not found' });
    }
    
    // Initialize the price scraper
    const priceScraper = new PriceScraper();
    
    // Test scrape the source
    const results = await priceScraper.testScrape(source, searchTerm);
    
    res.json(results);
  } catch (error) {
    logger.error('Error testing price scraper:', error);
    res.status(500).json({ error: 'Failed to test price scraper' });
  }
});

export default router;