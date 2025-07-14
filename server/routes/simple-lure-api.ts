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
    
    const { type, speciesTarget, sort, slug } = req.query;
    
    // Handle single lure lookup by slug
    if (slug && typeof slug === 'string') {
      console.log(`🎣 Looking up lure by slug: ${slug}`);
      try {
        const result = await db.execute(`SELECT * FROM lures WHERE slug = '${slug}' LIMIT 1`);
        
        if (result.rows.length === 0) {
          console.log(`❌ No lure found with slug: ${slug}`);
          return res.status(404).json({ error: 'Lure not found' });
        }
        
        const lure = result.rows[0];
        console.log(`✅ Found lure by slug: ${lure.name}`);
        return res.json(lure);
      } catch (error) {
        console.error('❌ Error fetching lure by slug:', error);
        return res.status(500).json({ error: 'Failed to fetch lure' });
      }
    }
    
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
    
    // Format the response to match frontend expectations
    const lures = result.rows.map((lure: any) => ({
      id: lure.id,
      name: lure.name,
      brand: lure.brand,
      model: lure.model,
      slug: lure.slug,
      description: lure.description,
      imageUrl: lure.image_url,
      featuredImage: lure.image_url, // Add this field for frontend compatibility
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
      updatedAt: lure.updated_at,
      hasPriceData: true // Simplified for now
    }));
    
    res.json(lures);
  } catch (error) {
    console.error('❌ Error fetching lures:', error);
    res.status(500).json({ 
      error: 'Failed to fetch lures', 
      message: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Get a single lure by ID (numeric only)
router.get('/lures/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    // If the ID is NaN, this might be a slug instead of an ID
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid lure ID - must be numeric' });
    }
    
    const result = await db.select().from(lures).where(eq(lures.id, id)).limit(1);
    
    if (result.length === 0) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    const lure = result[0];
    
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