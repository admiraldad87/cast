import { Router } from 'express';
import { db } from '../../db';
import { creators } from '@db/schema';
import { eq } from 'drizzle-orm';
import { isAdmin } from '../../middleware/auth';

const router = Router();

// Get all creators with additional fields for admin
router.get('/admin/creators', isAdmin, async (req, res) => {
  try {
    const allCreators = await db.query.creators.findMany({
      orderBy: (creators, { desc }) => [desc(creators.createdAt)],
    });
    
    res.json(allCreators);
  } catch (error) {
    console.error('Error fetching creators for admin:', error);
    res.status(500).json({ error: 'Failed to fetch creators' });
  }
});

// Update a creator's type
router.patch('/admin/creators/:id', isAdmin, async (req, res) => {
  const { id } = req.params;
  const { creator_type } = req.body;
  
  // Validate creator type
  const validTypes = ['bass', 'cat', 'pan', 'mixed'];
  if (!validTypes.includes(creator_type)) {
    return res.status(400).json({ error: 'Invalid creator type provided' });
  }
  
  try {
    const creatorId = parseInt(id);
    
    // Verify creator exists
    const existingCreator = await db.query.creators.findFirst({
      where: eq(creators.id, creatorId),
    });
    
    if (!existingCreator) {
      return res.status(404).json({ error: 'Creator not found' });
    }
    
    // Update creator type
    const updatedCreator = await db
      .update(creators)
      .set({ creator_type })
      .where(eq(creators.id, creatorId))
      .returning();
    
    res.json(updatedCreator[0]);
  } catch (error) {
    console.error('Error updating creator type:', error);
    res.status(500).json({ error: 'Failed to update creator type' });
  }
});

export default router;