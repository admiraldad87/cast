import { Router } from 'express';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const router = Router();

// Get lure by slug components (species/maker/name)
router.get('/lure/by-slug', async (req, res) => {
  try {
    const { species, maker, name } = req.query;
    
    if (!species || !maker || !name) {
      return res.status(400).json({ error: 'Missing required slug components' });
    }
    
    // Convert slugs back to searchable text
    const speciesSearch = String(species).replace(/-/g, ' ');
    const makerSearch = String(maker).replace(/-/g, ' ');
    const nameSearch = String(name).replace(/-/g, ' ');
    
    // Query database with price tracking information
    const result = await db.execute(sql`
      SELECT 
        l.*,
        COALESCE(
          (SELECT MIN(lp.price) FROM lure_prices lp WHERE lp.lure_id = l.id),
          l.price
        ) as cheapest_price,
        (SELECT ls.name FROM lure_prices lp 
         JOIN lure_sources ls ON lp.source_id = ls.id 
         WHERE lp.lure_id = l.id 
         ORDER BY lp.price ASC LIMIT 1) as cheapest_source
      FROM lures l
      WHERE 
        LOWER(l.brand) = LOWER(${makerSearch}) AND
        LOWER(l.name) = LOWER(${nameSearch})
      LIMIT 1
    `);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    const lure = result.rows[0];
    
    // Get all retailer pricing data for price comparison
    const priceTracking = await db.execute(sql`
      SELECT 
        lp.id,
        CAST(lp.price AS FLOAT) as price,
        lp.url,
        lp.in_stock,
        lp.last_checked_at,
        ls.name as source_name,
        ls.logo as source_logo,
        lp.currency
      FROM lure_prices lp
      JOIN lure_sources ls ON lp.source_id = ls.id
      WHERE lp.lure_id = ${lure.id}
      ORDER BY lp.price ASC
    `);
    
    // Format price tracking data
    const formattedPriceTracking = priceTracking.rows.map(row => ({
      id: row.id,
      price: row.price,
      source_name: row.source_name,
      source_logo: row.source_logo,
      url: row.url,
      in_stock: row.in_stock,
      last_checked_at: row.last_checked_at,
      currency: row.currency || 'USD'
    }));
    
    // Also get price history for the chart
    const priceHistory = await db.execute(sql`
      SELECT 
        CAST(lph.price AS FLOAT) as price,
        lph.recorded_at,
        ls.name as source_name
      FROM lure_price_history lph
      JOIN lure_sources ls ON lph.source_id = ls.id  
      WHERE lph.lure_id = ${lure.id}
      ORDER BY lph.recorded_at DESC
      LIMIT 100
    `);
    
    // Group price history by source for the chart
    const historyBySource = {};
    priceHistory.rows.forEach(row => {
      if (!historyBySource[row.source_name]) {
        historyBySource[row.source_name] = [];
      }
      historyBySource[row.source_name].push({
        date: row.recorded_at,
        price: row.price
      });
    });
    
    return res.json({
      ...lure,
      price_tracking: formattedPriceTracking,
      cheapest_price: formattedPriceTracking.length > 0 ? 
        Math.min(...formattedPriceTracking.filter(p => p.in_stock).map(p => p.price)) : null,
      cheapest_source: formattedPriceTracking.length > 0 ? 
        formattedPriceTracking.filter(p => p.in_stock).sort((a, b) => a.price - b.price)[0]?.source_name : null,
      history_by_source: historyBySource
    });
        ls.name as source_name,
        ls.logo_url as source_logo
      FROM lure_prices lp
      JOIN lure_sources ls ON lp.source_id = ls.id
      WHERE lp.lure_id = ${lure.id}
      ORDER BY CAST(lp.price AS FLOAT) ASC
    `);
    
    // Return lure with pricing data
    res.json({
      ...lure,
      price_tracking: priceTracking.rows
    });
    
  } catch (error) {
    console.error('Error fetching lure by slug:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get lure by ID (fallback for /lures/123 URLs)
router.get('/lure/:id', async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    
    if (isNaN(lureId)) {
      return res.status(400).json({ error: 'Invalid lure ID' });
    }
    
    const result = await db.execute(sql`
      SELECT * FROM lures WHERE id = ${lureId} LIMIT 1
    `);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    res.json(result.rows[0]);
    
  } catch (error) {
    console.error('Error fetching lure by ID:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;