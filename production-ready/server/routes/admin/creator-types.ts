import express from 'express';
import { db } from '@db';
import { creators } from '@db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

const router = express.Router();

// Middleware to check if user is admin
function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized', message: 'You must be logged in' });
  }
  
  if (!req.user.isAdmin) {
    return res.status(403).json({ error: 'Forbidden', message: 'Admin access required' });
  }
  
  next();
}

// Schema for updating creator type
const updateCreatorTypeSchema = z.object({
  creator_type: z.enum(['bass', 'cat', 'pan', 'mixed'])
});

// Get all creator types (the enum values)
router.get('/api/admin/creator-types', requireAdmin, async (req, res) => {
  try {
    // Return the predefined creator types
    const creatorTypes = ['bass', 'cat', 'pan', 'mixed'];
    res.json({ creatorTypes });
  } catch (error) {
    console.error('Error fetching creator types:', error);
    res.status(500).json({ error: 'Server error', message: 'Failed to fetch creator types' });
  }
});

// Get creators by type
router.get('/api/admin/creator-types/:type', requireAdmin, async (req, res) => {
  try {
    const { type } = req.params;
    
    // Validate the type parameter
    if (!['bass', 'cat', 'pan', 'mixed', 'all'].includes(type)) {
      return res.status(400).json({ error: 'Invalid creator type' });
    }
    
    let creatorsList;
    
    if (type === 'all') {
      // Get all creators with their type
      creatorsList = await db.select().from(creators);
    } else {
      // Get creators of the specified type
      creatorsList = await db
        .select()
        .from(creators)
        .where(eq(creators.creator_type, type));
    }
    
    res.json({ creators: creatorsList });
  } catch (error) {
    console.error(`Error fetching creators of type ${req.params.type}:`, error);
    res.status(500).json({ error: 'Server error', message: 'Failed to fetch creators' });
  }
});

// Update a creator's type
router.patch('/api/admin/creators/:id/type', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const creatorId = parseInt(id, 10);
    
    if (isNaN(creatorId)) {
      return res.status(400).json({ error: 'Invalid creator ID' });
    }
    
    // Validate request body
    const validationResult = updateCreatorTypeSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: validationResult.error.errors 
      });
    }
    
    const { creator_type } = validationResult.data;
    
    // Check if creator exists
    const existingCreator = await db
      .select()
      .from(creators)
      .where(eq(creators.id, creatorId))
      .limit(1);
    
    if (!existingCreator.length) {
      return res.status(404).json({ error: 'Creator not found' });
    }
    
    // Update the creator's type
    await db
      .update(creators)
      .set({ 
        creator_type,
        // Optionally log who made the change
        admin_notes: `${existingCreator[0].admin_notes ? existingCreator[0].admin_notes + '\n' : ''}Creator type updated to ${creator_type} by admin (${req.user!.username}) on ${new Date().toISOString()}`
      })
      .where(eq(creators.id, creatorId));
    
    res.json({ 
      success: true, 
      message: 'Creator type updated successfully',
      creator: {
        id: creatorId,
        creator_type
      }
    });
  } catch (error) {
    console.error(`Error updating creator ${req.params.id} type:`, error);
    res.status(500).json({ error: 'Server error', message: 'Failed to update creator type' });
  }
});

// Get counts of creators by type
router.get('/api/admin/creator-types-stats', requireAdmin, async (req, res) => {
  try {
    // Get all creators
    const allCreators = await db.select().from(creators);
    
    // Count by type
    const counts = {
      bass: allCreators.filter(c => c.creator_type === 'bass').length,
      cat: allCreators.filter(c => c.creator_type === 'cat').length,
      pan: allCreators.filter(c => c.creator_type === 'pan').length,
      mixed: allCreators.filter(c => c.creator_type === 'mixed').length,
      total: allCreators.length
    };
    
    res.json({ counts });
  } catch (error) {
    console.error('Error fetching creator type statistics:', error);
    res.status(500).json({ error: 'Server error', message: 'Failed to fetch creator type statistics' });
  }
});

// Bulk update creators
router.post('/api/admin/creators/bulk-update-types', requireAdmin, async (req, res) => {
  try {
    const { updates } = req.body;
    
    if (!Array.isArray(updates)) {
      return res.status(400).json({ error: 'Invalid request body, updates must be an array' });
    }
    
    const results = {
      successful: 0,
      failed: 0,
      errors: [] as { id: number; error: string }[]
    };
    
    // Process each update request
    for (const update of updates) {
      try {
        const { id, creator_type } = update;
        
        if (!id || !creator_type) {
          results.failed++;
          results.errors.push({ 
            id: id || 0, 
            error: 'Missing id or creator_type' 
          });
          continue;
        }
        
        // Validate creator type
        if (!['bass', 'cat', 'pan', 'mixed'].includes(creator_type)) {
          results.failed++;
          results.errors.push({ 
            id, 
            error: `Invalid creator_type: ${creator_type}` 
          });
          continue;
        }
        
        // Update the creator
        const updateResult = await db
          .update(creators)
          .set({ creator_type })
          .where(eq(creators.id, id));
        
        if (updateResult.rowCount > 0) {
          results.successful++;
        } else {
          results.failed++;
          results.errors.push({ 
            id, 
            error: 'Creator not found or no changes made' 
          });
        }
      } catch (updateError) {
        results.failed++;
        results.errors.push({ 
          id: update.id || 0, 
          error: String(updateError) 
        });
      }
    }
    
    res.json({
      success: true,
      message: `Updated ${results.successful} creators, ${results.failed} failed`,
      results
    });
  } catch (error) {
    console.error('Error processing bulk creator type updates:', error);
    res.status(500).json({ error: 'Server error', message: 'Failed to process bulk updates' });
  }
});

export default router;