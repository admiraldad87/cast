import express from 'express';
import { db } from '@db';
import { creeks, counties } from '@db/schema';
import { eq, and, like, sql } from 'drizzle-orm';

const router = express.Router();

// Lookup creek by state and name slugs
router.get('/api/creeks/lookup/:state/:name', async (req, res) => {
  try {
    // SAFETY: Add no-cache headers for real-time water data
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    const { state, name } = req.params;
    
    // Validate parameters
    if (!state || !name) {
      return res.status(400).json({ error: 'State and name parameters are required' });
    }
    
    // Convert slugs back to searchable format
    const stateSearch = state.replace(/-/g, ' ').toLowerCase();
    let nameSearch = name.replace(/-/g, ' ').toLowerCase();
    
    console.log(`Looking up creek by slugs: state="${stateSearch}", name="${nameSearch}"`);
    
    // Try exact match first (more specific search)
    let creek = await db
      .select({
        creek: creeks,
        county: counties
      })
      .from(creeks)
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(
        and(
          sql`${creeks.name} ILIKE ${`%${nameSearch}%`}`,
          sql`${counties.stateName} ILIKE ${`%${stateSearch}%`}`
        )
      )
      .limit(1);
    
    // If no exact match, try broader search
    if (!creek.length) {
      // Remove common suffixes and try again
      const nameVariations = [
        nameSearch,
        nameSearch.replace(' in', '').replace(' oh', '').replace(' ky', '').replace(' tn', '').replace(' pa', ''),
        nameSearch.split(' ').slice(0, -1).join(' '), // Remove last word (usually state)
      ];
      
      for (const variation of nameVariations) {
        if (variation.trim().length < 3) continue; // Skip very short searches
        
        creek = await db
          .select({
            creek: creeks,
            county: counties
          })
          .from(creeks)
          .leftJoin(counties, eq(creeks.countyId, counties.id))
          .where(
            and(
              sql`${creeks.name} ILIKE ${`%${variation.trim()}%`}`,
              sql`${counties.stateName} ILIKE ${`%${stateSearch}%`}`
            )
          )
          .limit(1);
          
        if (creek.length) {
          console.log(`Found creek with variation: "${variation}"`);
          break;
        }
      }
    }
    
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