/**
 * Simple Lure API - Direct connection to authentic lure data
 * Serves the imported Bass Pro Shops and Cabela's lures
 */

import { Router } from "express";
import { db } from "../db";

const router = Router();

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
    
    // Format the response to match frontend expectations
    const lures = result.rows.map((lure: any) => ({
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