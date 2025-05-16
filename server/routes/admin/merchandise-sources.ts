/**
 * Admin routes for merchandise sources management
 */
import express from 'express';
import { checkPermission } from '../../middleware/check-permission';
import { logger } from '../../utils/logger';
import { db } from '../../db';
import { lureSources } from '@shared/schema';
import { eq, desc } from 'drizzle-orm';
import { isAuthenticated, isAdmin } from '../../middleware/auth';
import { PriceScraper } from '../../utils/price-scraper';

const router = express.Router();

// Ensure all routes need admin permissions
router.use(isAuthenticated, isAdmin);

// Get all merchandise sources
router.get('/', async (req, res) => {
  try {
    const sources = await db
      .select()
      .from(lureSources)
      .orderBy(desc(lureSources.id));
    
    res.json(sources);
  } catch (error) {
    logger.error('Error fetching merchandise sources:', error);
    res.status(500).json({ error: 'Failed to fetch merchandise sources' });
  }
});

// Get a single merchandise source by ID
router.get('/:id', async (req, res) => {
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
router.post('/', async (req, res) => {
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

// Update an existing merchandise source
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Find the source first to check if it exists
    const [existingSource] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, parseInt(id)));
    
    if (!existingSource) {
      return res.status(404).json({ error: 'Merchandise source not found' });
    }
    
    const result = await db
      .update(lureSources)
      .set({
        ...req.body,
        updatedAt: new Date()
      })
      .where(eq(lureSources.id, parseInt(id)))
      .returning();
    
    res.json(result[0]);
  } catch (error) {
    logger.error(`Error updating merchandise source with ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to update merchandise source' });
  }
});

// Delete a merchandise source
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Find the source first to check if it exists
    const [existingSource] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, parseInt(id)));
    
    if (!existingSource) {
      return res.status(404).json({ error: 'Merchandise source not found' });
    }
    
    await db
      .delete(lureSources)
      .where(eq(lureSources.id, parseInt(id)));
    
    res.status(204).send();
  } catch (error) {
    logger.error(`Error deleting merchandise source with ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to delete merchandise source' });
  }
});

// Test scraping from a source
router.post('/:id/test-scrape', async (req, res) => {
  try {
    const { id } = req.params;
    const { searchTerm } = req.body;
    
    if (!searchTerm) {
      return res.status(400).json({ error: 'Search term is required' });
    }
    
    // Find the source
    const [source] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, parseInt(id)));
    
    if (!source) {
      return res.status(404).json({ error: 'Merchandise source not found' });
    }
    
    // Use the PriceScraper to test the scrape
    const result = await PriceScraper.testScrape(source, searchTerm);
    
    res.json(result);
  } catch (error) {
    logger.error(`Error testing scrape for source ID ${req.params.id}:`, error);
    res.status(500).json({ error: 'Failed to test scraping' });
  }
});

export default router;