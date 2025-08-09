
import { Router } from 'express';
import { db } from '../db';
import { sql } from 'drizzle-orm';

const router = Router();

// Get individual lure by slug
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    
    if (!slug) {
      return res.status(400).json({ error: 'Missing slug parameter' });
    }
    
    console.log(`🎣 Looking up lure by slug: ${slug}`);
    
    // First, let's check if the slug exists in the database
    const slugCheck = await db.execute(sql`
      SELECT name, slug, id FROM lures WHERE slug = ${slug} LIMIT 1
    `);
    
    console.log(`🎣 Slug check result:`, slugCheck.rows);
    
    // Query database using slug field
    const result = await db.execute(sql`
      SELECT 
        l.*,
        COALESCE(
          (SELECT MIN(CAST(lp.price AS FLOAT)) FROM lure_prices lp WHERE lp.lure_id = l.id),
          CAST(l.price AS FLOAT)
        ) as cheapest_price,
        (SELECT ls.name FROM lure_prices lp 
         JOIN lure_sources ls ON lp.source_id = ls.id 
         WHERE lp.lure_id = l.id 
         ORDER BY CAST(lp.price AS FLOAT) ASC LIMIT 1) as cheapest_source
      FROM lures l
      WHERE l.slug = ${slug}
      LIMIT 1
    `);
    
    if (result.rows.length === 0) {
      console.log(`❌ Lure not found for slug: ${slug}`);
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    const lure = result.rows[0];
    console.log(`✅ Found lure: ${lure.name} by ${lure.brand}`);
    
    // Get all retailer pricing data for price comparison
    const priceTracking = await db.execute(sql`
      SELECT 
        lp.id,
        CAST(lp.price AS FLOAT) as price,
        lp.url,
        lp.in_stock,
        lp.last_checked_at,
        ls.name as source_name,
        ls.logo_url as source_logo,
        lp.currency_code as currency
      FROM lure_prices lp
      JOIN lure_sources ls ON lp.source_id = ls.id
      WHERE lp.lure_id = ${lure.id}
      ORDER BY CAST(lp.price AS FLOAT) ASC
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
    
    // Return lure with pricing data
    res.json({
      ...lure,
      price_tracking: formattedPriceTracking,
      cheapest_price: lure.cheapest_price,
      cheapest_source: lure.cheapest_source
    });
    
  } catch (error) {
    console.error('Error fetching lure by slug:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get lure by slug components (species/maker/name)
router.get('/lure/by-slug', async (req, res) => {
  try {
    const { species, maker, name } = req.query;
    
    if (!maker || !name) {
      return res.status(400).json({ error: 'Missing required slug components (maker and name)' });
    }
    
    // Convert slugs back to searchable text
    const makerSearch = String(maker).replace(/-/g, ' ');
    const nameSearch = String(name).replace(/-/g, ' ');
    
    console.log(`🎣 Looking up lure by components: maker="${makerSearch}", name="${nameSearch}"`);
    
    // Check if the 'name' parameter is already the full slug
    // If name contains the maker, use it as-is, otherwise construct
    let possibleSlug = String(name);
    if (!possibleSlug.includes(String(maker))) {
      possibleSlug = `${maker}-${name}`;
    }
    console.log(`🎯 Trying slug lookup: ${possibleSlug}`);
    
    // Try slug-based lookup first (most reliable)
    const slugResult = await db.execute(sql`
      SELECT 
        l.*,
        COALESCE(
          (SELECT MIN(CAST(lp.price AS FLOAT)) FROM lure_prices lp WHERE lp.lure_id = l.id),
          CAST(l.price AS FLOAT)
        ) as cheapest_price,
        (SELECT ls.name FROM lure_prices lp 
         JOIN lure_sources ls ON lp.source_id = ls.id 
         WHERE lp.lure_id = l.id 
         ORDER BY CAST(lp.price AS FLOAT) ASC LIMIT 1) as cheapest_source
      FROM lures l
      WHERE l.slug = ${possibleSlug}
      LIMIT 1
    `);
    
    let result = slugResult;
    
    // If slug lookup fails, try text-based search
    if (result.rows.length === 0) {
      console.log(`🔍 Slug lookup failed, trying text search...`);
      result = await db.execute(sql`
        SELECT 
          l.*,
          COALESCE(
            (SELECT MIN(CAST(lp.price AS FLOAT)) FROM lure_prices lp WHERE lp.lure_id = l.id),
            CAST(l.price AS FLOAT)
          ) as cheapest_price,
          (SELECT ls.name FROM lure_prices lp 
           JOIN lure_sources ls ON lp.source_id = ls.id 
           WHERE lp.lure_id = l.id 
           ORDER BY CAST(lp.price AS FLOAT) ASC LIMIT 1) as cheapest_source
        FROM lures l
        WHERE 
          (
            (LOWER(l.brand) = LOWER(${makerSearch}) AND LOWER(l.name) LIKE LOWER(${'%' + nameSearch + '%'}))
            OR
            (COALESCE(l.brand, '') = '' AND LOWER(l.name) LIKE LOWER(${'%' + makerSearch + '%' + nameSearch + '%'}))
            OR 
            (LOWER(l.name) LIKE LOWER(${'%' + makerSearch + '%'}) AND LOWER(l.name) LIKE LOWER(${'%' + nameSearch + '%'}))
          )
        ORDER BY 
          CASE 
            WHEN LOWER(l.brand) = LOWER(${makerSearch}) THEN 1
            WHEN COALESCE(l.brand, '') = '' THEN 2
            ELSE 3
          END
        LIMIT 1
      `);
    }
    
    if (result.rows.length === 0) {
      console.log(`❌ Lure not found for: ${makerSearch}/${nameSearch}`);
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    const lure = result.rows[0];
    console.log(`✅ Found lure: ${lure.name} by ${lure.brand}`);
    
    // Get all retailer pricing data for price comparison
    const priceTracking = await db.execute(sql`
      SELECT 
        lp.id,
        CAST(lp.price AS FLOAT) as price,
        lp.url,
        lp.in_stock,
        lp.last_checked_at,
        ls.name as source_name,
        ls.logo_url as source_logo,
        lp.currency_code as currency
      FROM lure_prices lp
      JOIN lure_sources ls ON lp.source_id = ls.id
      WHERE lp.lure_id = ${lure.id}
      ORDER BY CAST(lp.price AS FLOAT) ASC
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
    
  } catch (error) {
    console.error('Error fetching lure by slug:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get lure by ID with complete price tracking data
router.get('/lure/:id', async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    
    if (isNaN(lureId)) {
      return res.status(400).json({ error: 'Invalid lure ID' });
    }
    
    console.log(`🎣 Looking up lure by ID: ${lureId}`);
    
    // Query database with comprehensive price tracking information
    const result = await db.execute(sql`
      SELECT 
        l.*,
        COALESCE(
          (SELECT MIN(CAST(lp.price AS FLOAT)) FROM lure_prices lp WHERE lp.lure_id = l.id AND lp.in_stock = true),
          CAST(l.price AS FLOAT)
        ) as cheapest_price,
        (SELECT ls.name FROM lure_prices lp 
         JOIN lure_sources ls ON lp.source_id = ls.id 
         WHERE lp.lure_id = l.id AND lp.in_stock = true
         ORDER BY CAST(lp.price AS FLOAT) ASC LIMIT 1) as cheapest_source
      FROM lures l
      WHERE l.id = ${lureId}
      LIMIT 1
    `);
    
    if (result.rows.length === 0) {
      console.log(`❌ Lure not found for ID: ${lureId}`);
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    const lure = result.rows[0];
    console.log(`✅ Found lure: ${lure.name} by ${lure.brand}`);
    
    // Get all retailer pricing data for price comparison
    const priceTracking = await db.execute(sql`
      SELECT 
        lp.id,
        CAST(lp.price AS FLOAT) as price,
        lp.url,
        lp.in_stock,
        lp.last_checked_at,
        ls.name as source_name,
        ls.logo_url as source_logo,
        lp.currency_code as currency
      FROM lure_prices lp
      JOIN lure_sources ls ON lp.source_id = ls.id
      WHERE lp.lure_id = ${lure.id}
      ORDER BY CAST(lp.price AS FLOAT) ASC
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
    
    // Get price history for the chart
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
    
    // Return lure with comprehensive pricing data
    res.json({
      ...lure,
      price_tracking: formattedPriceTracking,
      cheapest_price: lure.cheapest_price,
      cheapest_source: lure.cheapest_source,
      history_by_source: historyBySource
    });
    
  } catch (error) {
    console.error('Error fetching lure by ID:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
