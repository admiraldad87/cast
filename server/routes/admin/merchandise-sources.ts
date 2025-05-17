/**
 * Merchandise Sources Admin API
 * 
 * This module implements CRUD operations for managing merchandise sources
 * that are used for lure price tracking.
 */

import { Router } from 'express';
import { db } from '../../db';
import { lureSources } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { PriceScraper } from '../../utils/price-scraper';
import { checkIsAdmin } from '../../middleware/auth-middleware';

const router = Router();

// Secure all routes in this file with admin middleware
router.use(checkIsAdmin);

/**
 * Get all merchandise sources
 */
router.get('/', async (req, res) => {
  try {
    const sources = await db.select().from(lureSources);
    res.json(sources);
  } catch (error) {
    console.error('Error getting merchandise sources:', error);
    res.status(500).json({ message: 'Failed to get merchandise sources' });
  }
});

/**
 * Get a single merchandise source by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid ID format' });
    }

    const [source] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, id));

    if (!source) {
      return res.status(404).json({ message: 'Merchandise source not found' });
    }

    res.json(source);
  } catch (error) {
    console.error('Error getting merchandise source:', error);
    res.status(500).json({ message: 'Failed to get merchandise source' });
  }
});

/**
 * Create a new merchandise source
 */
router.post('/', async (req, res) => {
  try {
    const {
      name,
      url,
      logoUrl,
      description,
      isActive = true,
      apiKey,
      apiEndpoint,
      affiliation = false,
      affiliateCode,
      parseInstructions,
      scrapingFrequencyHours = 12
    } = req.body;

    // Validate required fields
    if (!name || !url) {
      return res.status(400).json({ message: 'Name and URL are required' });
    }

    // Set createdBy to the current user's ID
    const createdBy = req.user?.id || null;

    // Insert the new source
    const [newSource] = await db
      .insert(lureSources)
      .values({
        name,
        url,
        logoUrl: logoUrl || null,
        description: description || null,
        isActive,
        apiKey: apiKey || null,
        apiEndpoint: apiEndpoint || null,
        affiliation,
        affiliateCode: affiliateCode || null,
        parseInstructions: parseInstructions || null,
        scrapingFrequencyHours,
        createdBy,
        lastScrapedAt: null,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();

    res.status(201).json(newSource);
  } catch (error) {
    console.error('Error creating merchandise source:', error);
    res.status(500).json({ message: 'Failed to create merchandise source' });
  }
});

/**
 * Update a merchandise source
 */
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid ID format' });
    }

    const {
      name,
      url,
      logoUrl,
      description,
      isActive,
      apiKey,
      apiEndpoint,
      affiliation,
      affiliateCode,
      parseInstructions,
      scrapingFrequencyHours
    } = req.body;

    // Get the existing source
    const [existingSource] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, id));

    if (!existingSource) {
      return res.status(404).json({ message: 'Merchandise source not found' });
    }

    // Update the source
    const [updatedSource] = await db
      .update(lureSources)
      .set({
        name: name !== undefined ? name : existingSource.name,
        url: url !== undefined ? url : existingSource.url,
        logoUrl: logoUrl !== undefined ? logoUrl : existingSource.logoUrl,
        description: description !== undefined ? description : existingSource.description,
        isActive: isActive !== undefined ? isActive : existingSource.isActive,
        apiKey: apiKey !== undefined ? apiKey : existingSource.apiKey,
        apiEndpoint: apiEndpoint !== undefined ? apiEndpoint : existingSource.apiEndpoint,
        affiliation: affiliation !== undefined ? affiliation : existingSource.affiliation,
        affiliateCode: affiliateCode !== undefined ? affiliateCode : existingSource.affiliateCode,
        parseInstructions: parseInstructions !== undefined ? parseInstructions : existingSource.parseInstructions,
        scrapingFrequencyHours: scrapingFrequencyHours !== undefined 
          ? scrapingFrequencyHours 
          : existingSource.scrapingFrequencyHours,
        updatedAt: new Date()
      })
      .where(eq(lureSources.id, id))
      .returning();

    res.json(updatedSource);
  } catch (error) {
    console.error('Error updating merchandise source:', error);
    res.status(500).json({ message: 'Failed to update merchandise source' });
  }
});

/**
 * Delete a merchandise source
 */
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid ID format' });
    }

    // Check if the source exists
    const [existingSource] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, id));

    if (!existingSource) {
      return res.status(404).json({ message: 'Merchandise source not found' });
    }

    // Delete the source
    await db
      .delete(lureSources)
      .where(eq(lureSources.id, id));

    res.status(200).json({ message: 'Merchandise source deleted' });
  } catch (error) {
    console.error('Error deleting merchandise source:', error);
    res.status(500).json({ message: 'Failed to delete merchandise source' });
  }
});

/**
 * Test scraping from a source
 */
router.post('/:id/test-scrape', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid ID format' });
    }

    const { searchTerm } = req.body;
    if (!searchTerm) {
      return res.status(400).json({ message: 'Search term is required' });
    }

    // Get the source
    const [source] = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.id, id));

    if (!source) {
      return res.status(404).json({ message: 'Merchandise source not found' });
    }

    // Test scraping from the source
    const result = await PriceScraper.testScrape(source, searchTerm);
    
    res.json(result);
  } catch (error) {
    console.error('Error testing scraping:', error);
    res.status(500).json({ 
      success: false,
      price: null,
      url: null,
      inStock: false,
      message: `Error: ${error instanceof Error ? error.message : String(error)}` 
    });
  }
});

export default router;