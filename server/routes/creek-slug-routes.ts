import express from 'express';
import { db } from '@db';
import { creeks, counties } from '@db/schema';
import { eq, and, like, sql } from 'drizzle-orm';

const router = express.Router();

// Lookup creek by state and name slugs
router.get('/api/creeks/lookup/:state/:name', async (req, res) => {
  try {
    const { state, name } = req.params;
    
    // Validate parameters
    if (!state || !name) {
      return res.status(400).json({ error: 'State and name parameters are required' });
    }
    
    // Convert slugs back to searchable format
    const stateSearch = state.replace(/-/g, ' ').toLowerCase();
    const nameSearch = name.replace(/-/g, ' ').toLowerCase();
    
    console.log(`Looking up creek by slugs: state="${stateSearch}", name="${nameSearch}"`);
    
    // Find creek by state and name (case insensitive)
    const creek = await db
      .select({
        creek: creeks,
        county: counties
      })
      .from(creeks)
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(
        and(
          sql`LOWER(${creeks.name}) LIKE ${`%${nameSearch}%`}`,
          sql`LOWER(${creeks.state}) LIKE ${`%${stateSearch}%`}`
        )
      )
      .limit(1);
    
    if (!creek.length) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    // Return the creek ID for redirect
    res.json({ 
      creekId: creek[0].creek.id,
      creek: creek[0].creek,
      county: creek[0].county
    });
    
  } catch (error) {
    console.error('Error looking up creek by slug:', error);
    res.status(500).json({ error: 'Failed to lookup creek' });
  }
});

export default router;