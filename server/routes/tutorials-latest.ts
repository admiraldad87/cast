import { Router } from 'express';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const router = Router();

// Get latest tutorials
router.get('/api/tutorials/latest', async (req, res) => {
  try {
    // Get count parameter from query or default to 5
    const count = parseInt(req.query.count as string) || 5;
    
    // Get tutorials ordered by creation date with simplified query
    // Using the correct camelCase column names from the tutorials table
    const latestTutorials = await db.execute(sql`
      SELECT 
        id, 
        title, 
        description, 
        "createdAt", 
        "updatedAt"
      FROM 
        tutorials
      ORDER BY 
        "createdAt" DESC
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