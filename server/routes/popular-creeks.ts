import { Router } from 'express';
import { db } from '../db';
import { desc, sql } from 'drizzle-orm';

const router = Router();

// Get popular creeks
router.get('/api/creeks/popular', async (_req, res) => {
  try {
    // Get the most popular creeks based on view count, limited to 5
    const popularCreeks = await db.execute(sql`
      SELECT * FROM creeks 
      ORDER BY view_count DESC 
      LIMIT 5
    `);

    return res.json(popularCreeks);
  } catch (error) {
    console.error('Error fetching popular creeks:', error);
    return res.status(500).json({ 
      error: 'Failed to fetch popular creeks',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;