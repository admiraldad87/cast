import { Router } from 'express';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const router = Router();

// Get creator profile for the currently logged-in user
router.get('/api/creators/profile', async (req, res) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    // Check if user has a creator profile
    const creatorResult = await db.execute(sql`
      SELECT * FROM creators
      WHERE user_id = ${req.user.id}
      LIMIT 1
    `);
    
    if (creatorResult.rows.length === 0) {
      return res.status(404).json({
        message: "Creator profile not found", 
        code: "PROFILE_NOT_FOUND"
      });
    }

    return res.json(creatorResult.rows[0]);
  } catch (error) {
    console.error('Error fetching creator profile:', error);
    return res.status(500).json({
      error: 'Failed to fetch creator profile',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;