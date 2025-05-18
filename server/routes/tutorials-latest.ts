import { Router } from 'express';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const router = Router();

// Get latest tutorials
router.get('/api/tutorials/latest', async (req, res) => {
  try {
    // Get count parameter from query or default to 5
    const count = parseInt(req.query.count as string) || 5;
    
    // Get active tutorials with steps ordered by creation date
    const latestTutorials = await db.execute(sql`
      SELECT t.*, 
        (
          SELECT COUNT(*) 
          FROM tutorial_steps 
          WHERE tutorial_id = t.id
        ) as steps_count
      FROM tutorials t
      WHERE t.active = TRUE
      ORDER BY t.created_at DESC
      LIMIT ${count}
    `);

    return res.json(latestTutorials.rows);
  } catch (error) {
    console.error('Error fetching latest tutorials:', error);
    return res.status(400).json({
      error: 'Failed to fetch latest tutorials',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;