/**
 * Simplified Lure Admin Routes
 * A direct, simplified approach to lure source management
 */
import express from 'express';
import { db } from '../db';
import { lureSources } from '@shared/schema';
import { eq } from 'drizzle-orm';

const router = express.Router();

// Log all requests for debugging
router.use((req, res, next) => {
  console.log(`LURE-ADMIN REQUEST: ${req.method} ${req.url}`);
  next();
});

// Get all lure sources
router.get('/sources', async (req, res) => {
  try {
    console.log('Getting all lure sources');
    const sources = await db.select().from(lureSources);
    console.log(`Found ${sources.length} lure sources`);
    return res.status(200).json(sources);
  } catch (error) {
    console.error('Error fetching lure sources:', error);
    return res.status(500).json({ error: 'Failed to fetch lure sources' });
  }
});

// Create new lure source
router.post('/sources', async (req, res) => {
  try {
    console.log('Creating new lure source:', req.body);
    const result = await db.insert(lureSources).values(req.body).returning();
    return res.status(201).json(result[0]);
  } catch (error) {
    console.error('Error creating lure source:', error);
    return res.status(500).json({ error: 'Failed to create lure source' });
  }
});

// Update lure source
router.put('/sources/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`Updating lure source ${id}:`, req.body);
    
    const result = await db.update(lureSources)
      .set(req.body)
      .where(eq(lureSources.id, parseInt(id)))
      .returning();
      
    if (result.length === 0) {
      return res.status(404).json({ error: 'Lure source not found' });
    }
    
    return res.status(200).json(result[0]);
  } catch (error) {
    console.error('Error updating lure source:', error);
    return res.status(500).json({ error: 'Failed to update lure source' });
  }
});

// Delete lure source
router.delete('/sources/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`Deleting lure source ${id}`);
    
    await db.delete(lureSources)
      .where(eq(lureSources.id, parseInt(id)));
      
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Error deleting lure source:', error);
    return res.status(500).json({ error: 'Failed to delete lure source' });
  }
});

// Export using ES modules
export default router;