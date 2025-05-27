/**
 * Simple Lure API - Direct connection to authentic lure data
 * Serves the imported Bass Pro Shops and Cabela's lures
 */

import { Router } from "express";
import { db } from "../db";

const router = Router();

// Get lure by slug-based URL (brand/species/name)
router.get('/lures/by-slug/:brand/:species/:name', async (req, res) => {
  try {
    const { brand, species, name } = req.params;
    
    // Decode URL components and normalize for database lookup
    const decodedBrand = decodeURIComponent(brand);
    const decodedSpecies = decodeURIComponent(species);
    const decodedName = decodeURIComponent(name);
    
    console.log(`🎣 Looking up lure by slug: ${decodedBrand}/${decodedSpecies}/${decodedName}`);
    
    // Try multiple search strategies for authentic Bass Pro/Cabela's lures
    let query = `
      SELECT 
        id, name, brand, model, slug, description, image_url, price, weight, length,
        lure_type, water_type, depth_range, season, species_target, color, 
        hook_count, hook_size, created_at, updated_at, source_url, retailer
      FROM lures 
      WHERE LOWER(brand) = LOWER($1) 
      AND (LOWER(name) LIKE LOWER($2) OR LOWER(slug) LIKE LOWER($2))
      LIMIT 1
    `;
    
    // Use direct SQL query instead of db.query for better compatibility
    const { Pool } = require('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    
    let result = await pool.query(query, [decodedBrand, `%${decodedName}%`]);
    
    // If not found, try with original encoded name
    if (result.rows.length === 0) {
      result = await pool.query(query, [decodedBrand, `%${name}%`]);
    }
    
    // If still not found, try fuzzy matching on name only
    if (result.rows.length === 0) {
      query = `
        SELECT 
          id, name, brand, model, slug, description, image_url, price, weight, length,
          lure_type, water_type, depth_range, season, species_target, color, 
          hook_count, hook_size, created_at, updated_at, source_url, retailer
        FROM lures 
        WHERE LOWER(name) LIKE LOWER($1)
        LIMIT 1
      `;
      result = await pool.query(query, [`%${decodedName}%`]);
    }
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    const lure = result.rows[0];
    console.log(`✅ Found lure: ${lure.name} by ${lure.brand}`);
    
    res.json(lure);
  } catch (error) {
    console.error('❌ Error fetching lure by slug:', error);
    res.status(500).json({ error: 'Failed to fetch lure' });
  }
});

// Get all lures with filtering options
router.get('/lures', async (req, res) => {
  try {
    console.log('🎣 Fetching lures from database...');
    
    const { type, speciesTarget, sort } = req.query;
    
    // Build the base query
    let query = `
      SELECT 
        id,
        name,
        brand,
        model,
        slug,
        description,
        image_url,
        price,
        weight,
        length,
        color,
        material,
        manufacturer,
        average_rating,
        review_count,
        is_active,
        created_at,
        updated_at
      FROM lures 
      WHERE is_active = true
    `;
    
    // Add sorting
    if (sort === 'price') {
      query += ' ORDER BY price ASC';
    } else if (sort === 'rating') {
      query += ' ORDER BY average_rating DESC';
    } else {
      query += ' ORDER BY name ASC';
    }
    
    const result = await db.execute(query);
    
    console.log(`✅ Found ${result.rows.length} lures in database`);
    
    // Get price data for each lure to enable price comparison
    const lureIds = result.rows.map(lure => lure.id);
    const priceQuery = `
      SELECT 
        lp.lure_id,
        ls.name as retailer_name,
        lp.price,
        lp.currency_code,
        lp.in_stock,
        lp.url,
        ls.id as source_id
      FROM lure_prices lp
      JOIN lure_sources ls ON lp.source_id = ls.id
      WHERE lp.lure_id = ANY($1)
      ORDER BY lp.lure_id, lp.price ASC
    `;
    
    const pricesResult = await db.execute(priceQuery, [lureIds]);
    const pricesByLure = pricesResult.rows.reduce((acc: any, price: any) => {
      if (!acc[price.lure_id]) acc[price.lure_id] = [];
      acc[price.lure_id].push(price);
      return acc;
    }, {});

    // Format the response to match frontend expectations
    const lures = result.rows.map((lure: any) => {
      const lurePrices = pricesByLure[lure.id] || [];
      const minPrice = lurePrices.length > 0 ? Math.min(...lurePrices.map((p: any) => parseFloat(p.price))) : parseFloat(lure.price);
      
      return {
        id: lure.id,
        name: lure.name,
        brand: lure.brand,
        model: lure.model,
        slug: lure.slug,
        description: lure.description,
        imageUrl: lure.image_url,
        featuredImage: lure.image_url, // Add this field for frontend compatibility
        price: parseFloat(lure.price),
        currentLowestPrice: minPrice,
        weight: lure.weight,
        length: lure.length,
        color: lure.color,
        material: lure.material,
        manufacturer: lure.manufacturer,
        averageRating: lure.average_rating,
        reviewCount: lure.review_count,
        isActive: lure.is_active,
        createdAt: lure.created_at,
        updatedAt: lure.updated_at,
        hasPriceData: lurePrices.length > 0,
        prices: lurePrices.map((p: any) => ({
          retailer: p.retailer_name,
          price: parseFloat(p.price),
          currency: p.currency_code,
          inStock: p.in_stock,
          url: p.url,
          sourceId: p.source_id
        }))
      };
    });
    
    res.json(lures);
  } catch (error) {
    console.error('❌ Error fetching lures:', error);
    res.status(500).json({ 
      error: 'Failed to fetch lures', 
      message: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Get a single lure by ID
router.get('/lures/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    const result = await db.execute(
      'SELECT * FROM lures WHERE id = $1 AND is_active = true',
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    const lure = result.rows[0];
    
    // Format the response
    const formattedLure = {
      id: lure.id,
      name: lure.name,
      brand: lure.brand,
      model: lure.model,
      slug: lure.slug,
      description: lure.description,
      imageUrl: lure.image_url,
      price: parseFloat(lure.price),
      weight: lure.weight,
      length: lure.length,
      color: lure.color,
      material: lure.material,
      manufacturer: lure.manufacturer,
      averageRating: lure.average_rating,
      reviewCount: lure.review_count,
      isActive: lure.is_active,
      createdAt: lure.created_at,
      updatedAt: lure.updated_at
    };
    
    res.json(formattedLure);
  } catch (error) {
    console.error('❌ Error fetching lure:', error);
    res.status(500).json({ 
      error: 'Failed to fetch lure', 
      message: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Get lure brands
router.get('/lure-brands', async (req, res) => {
  try {
    const result = await db.execute(`
      SELECT DISTINCT brand 
      FROM lures 
      WHERE brand IS NOT NULL AND is_active = true 
      ORDER BY brand
    `);
    
    const brands = result.rows.map((row: any) => row.brand);
    res.json(brands);
  } catch (error) {
    console.error('❌ Error fetching brands:', error);
    res.status(500).json({ 
      error: 'Failed to fetch brands', 
      message: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

export { router as simpleLureApi };