import { Router } from "express";
import { db } from "../db";
import { eq, desc, and, or, ilike, sql, isNotNull } from "drizzle-orm";
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import pkg from 'pg';
const { Pool } = pkg;
import { 
  lureSources, 
  lures, 
  lurePrices, 
  lurePriceHistory, 
  lurePriceAlerts,
  lureReviews,
  sourceApiLogs,
  insertLureSourceSchema,
  insertLureSchema,
  insertLurePriceSchema,
  insertLureReviewSchema
} from "../../shared/schema";
import { verifyToken } from "../jwt-auth";

// JWT-based authentication middleware
const requireAuth = (req: any, res: any, next: any) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

const requireAdmin = (req: any, res: any, next: any) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (!req.user.isAdmin) {
    return res.status(403).json({ error: 'Admin permission required' });
  }
  next();
};

const router = Router();

// Create PostgreSQL pool for raw queries
const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

// ===== ADMIN LURE SOURCE MANAGEMENT =====

// Get all lure sources (admin only)
router.get('/admin/lure-sources', verifyToken, requireAdmin, async (req, res) => {
  try {
    const sources = await db.select().from(lureSources).orderBy(desc(lureSources.createdAt));
    res.json(sources);
  } catch (error) {
    console.error('Error fetching lure sources:', error);
    res.status(500).json({ message: 'Failed to fetch lure sources' });
  }
});

// Create new lure source (admin only)
router.post('/admin/lure-sources', verifyToken, requireAdmin, async (req, res) => {
  try {
    const validatedData = insertLureSourceSchema.parse(req.body);
    const [newSource] = await db.insert(lureSources).values(validatedData).returning();
    res.status(201).json(newSource);
  } catch (error) {
    console.error('Error creating lure source:', error);
    res.status(500).json({ message: 'Failed to create lure source' });
  }
});

// Update lure source (admin only)
router.put('/admin/lure-sources/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = insertLureSourceSchema.parse(req.body);

    const [updatedSource] = await db
      .update(lureSources)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(eq(lureSources.id, id))
      .returning();

    if (!updatedSource) {
      return res.status(404).json({ message: 'Lure source not found' });
    }

    res.json(updatedSource);
  } catch (error) {
    console.error('Error updating lure source:', error);
    res.status(500).json({ message: 'Failed to update lure source' });
  }
});

// Delete lure source (admin only)
router.delete('/admin/lure-sources/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const [deletedSource] = await db
      .delete(lureSources)
      .where(eq(lureSources.id, id))
      .returning();

    if (!deletedSource) {
      return res.status(404).json({ message: 'Lure source not found' });
    }

    res.json({ message: 'Lure source deleted successfully' });
  } catch (error) {
    console.error('Error deleting lure source:', error);
    res.status(500).json({ message: 'Failed to delete lure source' });
  }
});

// Test lure source API connection (admin only)
router.post('/admin/lure-sources/:id/test', requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const [source] = await db.select().from(lureSources).where(eq(lureSources.id, id));
    if (!source) {
      return res.status(404).json({ message: 'Lure source not found' });
    }

    const startTime = Date.now();
    let success = false;
    let error = null;

    try {
      // Simple API test - try to fetch from the base URL
      const response = await fetch(source.baseUrl, {
        method: 'GET',
        headers: {
          'User-Agent': 'OurCasts Lure Tracker',
          ...(source.apiKey && { 'Authorization': `Bearer ${source.apiKey}` })
        }
      });

      success = response.ok;
      if (!success) {
        error = `HTTP ${response.status}: ${response.statusText}`;
      }
    } catch (fetchError: any) {
      error = fetchError.message;
    }

    const responseTime = Date.now() - startTime;

    // Log the test result
    await db.insert(sourceApiLogs).values({
      sourceId: id,
      endpoint: source.baseUrl,
      method: 'GET',
      statusCode: success ? 200 : 0,
      responseTime,
      success,
      errorMessage: error,
      requestData: JSON.stringify({ type: 'connection_test' }),
      responseData: success ? 'Connection successful' : error
    });

    // Update source stats
    await db
      .update(lureSources)
      .set({
        totalRequests: sql`${lureSources.totalRequests} + 1`,
        successfulRequests: success ? sql`${lureSources.successfulRequests} + 1` : lureSources.successfulRequests,
        lastSync: new Date(),
        updatedAt: new Date()
      })
      .where(eq(lureSources.id, id));

    res.json({
      success,
      responseTime,
      error,
      message: success ? 'Connection test successful' : 'Connection test failed'
    });
  } catch (error) {
    console.error('Error testing lure source:', error);
    res.status(500).json({ message: 'Failed to test lure source' });
  }
});

// ===== ADMIN LURE MANAGEMENT =====

// Test admin authentication
router.get('/admin/test', requireAdmin, async (req, res) => {
  res.json({ message: 'Admin authentication working!', user: req.user });
});

// Get single lure for editing (admin only) - MUST come before /admin/lures
router.get('/admin/lures/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    if (isNaN(lureId)) {
      return res.status(400).json({ message: 'Invalid lure ID' });
    }

    const result = await db.execute(sql`
      SELECT 
        id, name, brand, model, description, image_url as "imageUrl",
        price, size, weight, length, color, color_description as "colorDescription",
        pattern, hook_size as "hookSize", material, manufacturer,
        buy_url as "buyUrl", article_url as "articleUrl",
        availability_status as "availabilityStatus",
        featured, is_active as "isActive",
        average_rating as "averageRating", review_count as "reviewCount",
        view_count as "viewCount", created_at as "createdAt",
        updated_at as "updatedAt", slug
      FROM lures 
      WHERE id = ${lureId}
    `);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Lure not found' });
    }

    console.log('Successfully fetched lure', lureId, 'for editing');
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching lure for edit:', error);
    res.status(500).json({ 
      message: 'Failed to fetch lure', 
      error: String(error)
    });
  }
});

// Get all lures for admin management with pagination and sorting
router.get('/admin/lures', verifyToken, requireAdmin, async (req, res) => {
  console.log('🔍 Admin lures endpoint called with auth:', req.user?.username, req.user?.isAdmin);
  try {
    console.log('Admin lures endpoint reached - fetching real data from database');
    
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const search = req.query.search as string;
    const sortBy = req.query.sortBy as string || 'id';
    const sortOrder = req.query.sortOrder as string || 'ASC';
    const offset = (page - 1) * limit;

    // Build search condition
    let searchCondition = sql``;
    if (search) {
      searchCondition = sql`WHERE (name ILIKE ${`%${search}%`} OR brand ILIKE ${`%${search}%`} OR description ILIKE ${`%${search}%`})`;
    }

    // Build sort condition
    const validSortColumns = ['id', 'name', 'brand', 'created_at', 'view_count', 'average_rating'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'id';
    const sortDirection = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    
    const result = await db.execute(sql`
      SELECT 
        id, name, brand, model, description, image_url as "imageUrl",
        price, size, weight, length, color, color_description as "colorDescription",
        pattern, hook_size as "hookSize", material, manufacturer,
        buy_url as "buyUrl", article_url as "articleUrl",
        availability_status as "availabilityStatus",
        featured, is_active as "isActive",
        average_rating as "averageRating", review_count as "reviewCount",
        view_count as "viewCount", created_at as "createdAt",
        updated_at as "updatedAt", slug
      FROM lures 
      ${searchCondition}
      ORDER BY ${sql.raw(sortColumn)} ${sql.raw(sortDirection)}
      LIMIT ${limit} OFFSET ${offset}
    `);

    // Get total count for pagination
    const countResult = await db.execute(sql`
      SELECT COUNT(*) as total FROM lures ${searchCondition}
    `);
    const total = countResult.rows[0]?.total || 0;
    
    console.log(`Successfully fetched ${result.rows.length} lures from database (page ${page})`);
    res.json({
      data: result.rows,
      pagination: {
        page,
        limit,
        total: parseInt(total),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin lures query error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch lures', 
      error: String(error)
    });
  }
});



// Create new lure (admin only)
router.post('/admin/lures', requireAdmin, async (req, res) => {
  try {
    const validatedData = insertLureSchema.parse(req.body);
    const [newLure] = await db.insert(lures).values(validatedData).returning();
    res.status(201).json(newLure);
  } catch (error) {
    console.error('Error creating lure:', error);
    res.status(500).json({ message: 'Failed to create lure' });
  }
});

// Update lure (admin only) - Fixed with proper auth
router.put('/admin/lures/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid lure ID' });
    }

    // Clean the data before validation
    const cleanData = { ...req.body };
    delete cleanData.createdAt;
    delete cleanData.updatedAt;
    delete cleanData.slug;
    delete cleanData.categoryName;
    delete cleanData.averageRating;
    delete cleanData.reviewCount;
    delete cleanData.viewCount;

    // Convert boolean strings to actual booleans
    if (typeof cleanData.featured === 'string') {
      cleanData.featured = cleanData.featured === 'true';
    }
    if (typeof cleanData.isActive === 'string') {
      cleanData.isActive = cleanData.isActive === 'true';
    }

    console.log('Updating lure with data:', cleanData);

    const [updatedLure] = await db
      .update(lures)
      .set({ 
        ...cleanData, 
        updatedAt: new Date() 
      })
      .where(eq(lures.id, id))
      .returning();

    if (!updatedLure) {
      return res.status(404).json({ message: 'Lure not found' });
    }

    console.log('Lure updated successfully:', id);
    res.json(updatedLure);
  } catch (error) {
    console.error('Error updating lure:', error);
    res.status(500).json({ 
      message: 'Failed to update lure',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ===== PUBLIC LURE API =====

// Get all lures (public)
router.get('/lures', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 12; // Optimized for mobile-first loading
    const type = req.query.type as string;
    const search = req.query.search as string;
    const brand = req.query.brand as string;
    const sort = req.query.sort as string;

    // Build WHERE conditions
    let whereConditions = sql`WHERE is_active = true`;
    
    if (type) {
      whereConditions = sql`${whereConditions} AND type ILIKE ${`%${type}%`}`;
    }
    
    if (search) {
      whereConditions = sql`${whereConditions} AND (name ILIKE ${`%${search}%`} OR COALESCE(brand, manufacturer) ILIKE ${`%${search}%`})`;
    }
    
    if (brand) {
      whereConditions = sql`${whereConditions} AND COALESCE(brand, manufacturer) ILIKE ${`%${brand}%`}`;
    }

    // Build ORDER BY clause
    let orderByClause = sql`ORDER BY created_at DESC`;
    if (sort) {
      switch (sort) {
        case 'name-asc':
          orderByClause = sql`ORDER BY name ASC`;
          break;
        case 'name-desc':
          orderByClause = sql`ORDER BY name DESC`;
          break;
        case 'newest':
          orderByClause = sql`ORDER BY created_at DESC`;
          break;
        case 'oldest':
          orderByClause = sql`ORDER BY created_at ASC`;
          break;
        default:
          orderByClause = sql`ORDER BY created_at DESC`;
      }
    }

    // Get total count for pagination
    const countQuery = sql`
      SELECT COUNT(*) as total
      FROM lures 
      ${whereConditions}
    `;
    
    const countResult = await db.execute(countQuery);
    const total = parseInt(countResult.rows[0].total);
    const totalPages = Math.ceil(total / limit);

    // Get lures with proper field mapping
    const luresQuery = sql`
      SELECT 
        id, name, 
        COALESCE(brand, manufacturer) as brand,
        model, type, description, 
        image_url as "imageUrl",
        weight, length, color as colors,
        water_type as "waterType", 
        depth_range as "depthRange",
        best_seasons as "bestSeasons",
        target_species as "targetSpecies",
        retrieval_tips as "retrievalTips",
        best_conditions as "bestConditions",
        effectiveness_rating as "effectivenessRating",
        is_verified as "isVerified",
        created_at as "createdAt",
        updated_at as "updatedAt"
      FROM lures 
      ${whereConditions}
      ${orderByClause}
      LIMIT ${limit} OFFSET ${(page - 1) * limit}
    `;
    
    const result = await db.execute(luresQuery);
    const luresList = result.rows;

    // Return paginated response
    res.json({
      lures: luresList,
      pagination: {
        currentPage: page,
        totalPages,
        total,
        limit,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching lures:', error);
    res.status(500).json({ message: 'Failed to fetch lures' });
  }
});

// Get unique lure brands for filtering
router.get('/lure-brands', async (req, res) => {
  try {
    // Get unique manufacturers and brands from lures using raw SQL
    const brandsQuery = sql`
      SELECT DISTINCT 
        COALESCE(manufacturer, brand) as brand_name
      FROM lures 
      WHERE COALESCE(manufacturer, brand) IS NOT NULL 
        AND COALESCE(manufacturer, brand) != ''
        AND is_active = true
      ORDER BY brand_name
    `;
    
    const result = await db.execute(brandsQuery);
    
    // Transform to expected format with temporary IDs
    const brands = result.rows.map((row: any, index: number) => ({
      id: index + 1,
      name: row.brand_name
    }));
    
    res.json(brands);
  } catch (error) {
    console.error('Error fetching lure brands:', error);
    res.status(500).json({ error: 'Failed to fetch lure brands' });
  }
});

// Get lure categories for filtering
router.get('/lures/categories', async (req, res) => {
  try {
    // Return hardcoded categories to avoid enum issues for now
    const categories = [
      { id: 1, name: 'Spinnerbait' },
      { id: 2, name: 'Crankbait' },
      { id: 3, name: 'Jig' },
      { id: 4, name: 'Topwater' },
      { id: 5, name: 'Soft Plastic' },
      { id: 6, name: 'Swimbait' },
      { id: 7, name: 'Spoon' },
      { id: 8, name: 'Other' }
    ];
    
    res.json(categories);
  } catch (error) {
    console.error('Error fetching lure categories:', error);
    res.status(500).json({ error: 'Failed to fetch lure categories' });
  }
});

// Get lure statistics for the frontend counter (must come before /:id route)
router.get('/lures/stats', async (req, res) => {
  try {
    console.log('Fetching lure statistics...');
    
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM lures) as total_lures,
        (SELECT COUNT(DISTINCT lure_id) FROM lure_price_history) as lures_with_price_history,
        (SELECT COUNT(DISTINCT lure_id) FROM lure_prices) as lures_with_current_prices,
        (SELECT COUNT(DISTINCT lp.lure_id) FROM lure_prices lp WHERE lp.in_stock = true) as lures_in_stock
    `;
    
    const result = await pool.query(statsQuery);
    const stats = result.rows[0];
    
    const response = {
      total: parseInt(stats.total_lures),
      withPriceHistory: parseInt(stats.lures_with_price_history),
      withCurrentPrices: parseInt(stats.lures_with_current_prices),
      inStock: parseInt(stats.lures_in_stock)
    };
    
    console.log('Lure statistics:', response);
    res.json(response);
  } catch (error) {
    console.error('Error fetching lure statistics:', error);
    res.status(500).json({ message: 'Failed to fetch lure statistics' });
  }
});

// Get single lure with details (public)
router.get('/lures/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid lure ID' });
    }

    const lureResult = await db.select().from(lures).where(eq(lures.id, id)).limit(1);
    
    if (lureResult.length === 0) {
      return res.status(404).json({ message: 'Lure not found' });
    }
    
    const lure = lureResult[0];
    if (!lure) {
      return res.status(404).json({ message: 'Lure not found' });
    }

    // For now, return basic lure data without price tracking (since those tables may not exist yet)
    res.json({
      ...lure,
      hasPriceData: false,
      prices: [],
      price_tracking: [],
      cheapest_price: null,
      cheapest_source: null,
      reviews: [],
      averageRating: null
    });
  } catch (error) {
    console.error('Error fetching lure details:', error);
    res.status(500).json({ message: 'Failed to fetch lure details' });
  }
});

// ===== PRICE TRACKING =====

// Get price history for a lure (public)
router.get('/lures/:id/price-history', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const days = parseInt(req.query.days as string) || 30;
    
    console.log(`Fetching price history for lure ${id}, days: ${days}`);
    
    // Use PostgreSQL pool for raw queries
    const query = `
      SELECT 
        lph.price,
        lph.in_stock,
        lph.recorded_at,
        lph.currency_code as currency,
        ls.name as source_name
      FROM lure_price_history lph
      JOIN lure_sources ls ON lph.source_id = ls.id
      WHERE lph.lure_id = $1 
        AND lph.recorded_at >= NOW() - INTERVAL '${days} days'
      ORDER BY lph.recorded_at ASC
    `;
    
    const result = await pool.query(query, [id]);
    console.log(`Query returned ${result.rows.length} rows`);
    
    // Group by date for daily averages
    const dailyPrices = result.rows.reduce((acc: any[], row: any) => {
      const date = new Date(row.recorded_at).toISOString().split('T')[0];
      const existing = acc.find(item => item.date === date);
      
      if (existing) {
        existing.prices.push(parseFloat(row.price));
        existing.sources.add(row.source_name);
      } else {
        acc.push({
          date,
          prices: [parseFloat(row.price)],
          sources: new Set([row.source_name]),
          inStock: row.in_stock,
          currency: row.currency || 'USD'
        });
      }
      return acc;
    }, []);

    // Calculate daily averages and min/max
    const processedData = dailyPrices.map(day => ({
      date: day.date,
      avgPrice: day.prices.reduce((a: number, b: number) => a + b, 0) / day.prices.length,
      minPrice: Math.min(...day.prices),
      maxPrice: Math.max(...day.prices),
      sources: Array.from(day.sources),
      inStock: day.inStock,
      currency: day.currency
    }));

    res.json({ priceHistory: processedData });
  } catch (error) {
    console.error('Error fetching price history:', error);
    res.status(500).json({ message: 'Failed to fetch price history' });
  }
});

// Create price alert (authenticated users)
router.post('/lures/:id/price-alerts', verifyToken, requireAuth, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    const { targetPrice } = req.body;
    const userId = req.user?.id;
    
    console.log(`Creating price alert: lureId=${lureId}, targetPrice=${targetPrice}, userId=${userId}`);

    if (!userId || userId === -1) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    if (!lureId || !targetPrice) {
      return res.status(400).json({ error: 'Lure ID and target price are required' });
    }

    const [alert] = await db.insert(lurePriceAlerts).values({
      userId,
      lureId,
      targetPrice: parseFloat(targetPrice)
    }).returning();

    console.log('Price alert created successfully:', alert);
    res.status(201).json(alert);
  } catch (error) {
    console.error('Error creating price alert:', error);
    res.status(500).json({ message: 'Failed to create price alert' });
  }
});

// ===== REVIEWS =====

// Add lure review (authenticated users)
router.post('/lures/:id/reviews', requireAuth, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    const userId = req.user!.id;

    const validatedData = insertLureReviewSchema.parse({
      ...req.body,
      lureId,
      userId
    });

    const [review] = await db.insert(lureReviews).values(validatedData).returning();
    res.status(201).json(review);
  } catch (error) {
    console.error('Error creating lure review:', error);
    res.status(500).json({ message: 'Failed to create lure review' });
  }
});

// ===== ADMIN IMAGE UPLOAD =====

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(process.cwd(), 'uploads');
    // Ensure uploads directory exists
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with original extension
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileExtension = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + fileExtension);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Only allow image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Upload image for lures (admin only)
router.post('/admin/media/upload-image', verifyToken, requireAdmin, upload.single('image'), async (req: any, res: any) => {
  try {
    console.log('Image upload request received:', req.file);
    
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No image file provided' 
      });
    }

    // Generate the URL path for the uploaded image
    const imageUrl = `/uploads/${req.file.filename}`;
    
    console.log('Image uploaded successfully:', imageUrl);
    
    res.json({
      success: true,
      url: imageUrl,
      message: 'Image uploaded successfully',
      filename: req.file.filename
    });
  } catch (error) {
    console.error('Error uploading image:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to upload image',
      error: error.message 
    });
  }
});

// Delete lure (admin only) - Support both JWT and session auth
router.delete('/admin/lures/:id', (req, res, next) => {
  // First try JWT authentication
  verifyToken(req, res, () => {
    // If JWT auth succeeded, use JWT middleware
    if (req.user) {
      return requireAdmin(req, res, next);
    }
    
    // If no JWT user, check session authentication
    if (req.isAuthenticated && req.isAuthenticated() && req.user && (req.user as any).isAdmin) {
      return next();
    }
    
    // No valid authentication found
    return res.status(403).json({ error: 'Admin permission required' });
  });
}, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    console.log(`Attempting to delete lure with ID: ${id}`);
    
    if (isNaN(id)) {
      return res.status(400).json({ message: 'Invalid lure ID' });
    }

    // First check if the lure exists
    const existingLure = await db.select().from(lures).where(eq(lures.id, id)).limit(1);
    
    if (existingLure.length === 0) {
      return res.status(404).json({ message: 'Lure not found' });
    }

    // Delete related records first to avoid foreign key constraints
    await db.delete(lurePrices).where(eq(lurePrices.lureId, id));
    await db.delete(lurePriceHistory).where(eq(lurePriceHistory.lureId, id));

    // Delete the lure
    await db.delete(lures).where(eq(lures.id, id));

    console.log('Lure deleted successfully:', id);
    res.json({ message: 'Lure deleted successfully', deletedId: id });
  } catch (error) {
    console.error('Error deleting lure:', error);
    // Ensure we always send a response and don't crash the server
    if (!res.headersSent) {
      res.status(500).json({ 
        message: 'Failed to delete lure', 
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
});

export { router as lureRoutes };