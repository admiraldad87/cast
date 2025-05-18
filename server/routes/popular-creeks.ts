import { Router } from 'express';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const router = Router();

// Get popular creeks
router.get('/api/creeks/popular', async (req, res) => {
  try {
    // Get the limit of results to return (default to 5)
    const limit = parseInt(req.query.limit as string) || 5;
    
    // Query popular creeks from favorite counts
    const popularCreeks = await db.execute(sql`
      SELECT 
        c.id,
        c.usgs_id,
        c.name,
        c.state,
        c.county,
        c.metadata,
        COUNT(cf.creek_id) AS favorite_count
      FROM 
        creeks c
      LEFT JOIN 
        creek_favorites cf ON c.id = cf.creek_id
      GROUP BY 
        c.id
      ORDER BY 
        favorite_count DESC, c.name ASC
      LIMIT ${limit}
    `);
    
    // Return the data without trying to fetch additional details
    // This avoids the error we were seeing with getCachedCreekDetails
    return res.json(popularCreeks.rows.map(creek => ({
      id: creek.id,
      usgsId: creek.usgs_id,
      name: creek.name,
      state: creek.state,
      county: creek.county,
      favoriteCount: parseInt(creek.favorite_count || '0'),
      metadata: creek.metadata
    })));
  } catch (error) {
    console.error('Error fetching popular creeks:', error);
    return res.status(500).json({
      error: 'Failed to fetch popular creeks',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;