import { Router } from "express";
import { db } from "../db";
import { eq, desc, and, or, ilike, sql } from "drizzle-orm";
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
} from "../../shared/lure-schema";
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

// Get all lures for admin management - bypassing ORM completely
router.get('/api/admin/lures', verifyToken, requireAdmin, async (req, res) => {
  try {
    console.log('Admin lures endpoint reached - fetching real data from database');
    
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
      ORDER BY id ASC
    `);
    
    console.log(`Successfully fetched ${result.rows.length} lures from database`);
    res.json(result.rows);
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

// Update lure (admin only)
router.put('/admin/lures/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = insertLureSchema.parse(req.body);

    const [updatedLure] = await db
      .update(lures)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(eq(lures.id, id))
      .returning();

    if (!updatedLure) {
      return res.status(404).json({ message: 'Lure not found' });
    }

    res.json(updatedLure);
  } catch (error) {
    console.error('Error updating lure:', error);
    res.status(500).json({ message: 'Failed to update lure' });
  }
});

// ===== PUBLIC LURE API =====

// Get all lures (public)
router.get('/lures', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const type = req.query.type as string;
    const search = req.query.search as string;

    let query = db.select().from(lures);
    let whereConditions = [eq(lures.isVerified, true)];

    if (type) {
      whereConditions.push(eq(lures.type, type as any));
    }

    if (search) {
      const searchCondition = or(
        ilike(lures.name, `%${search}%`),
        ilike(lures.brand, `%${search}%`)
      );
      if (searchCondition) {
        whereConditions.push(searchCondition);
      }
    }

    const luresList = await db.select().from(lures)
      .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
      .orderBy(desc(lures.createdAt))
      .limit(limit)
      .offset((page - 1) * limit);

    res.json(luresList);
  } catch (error) {
    console.error('Error fetching lures:', error);
    res.status(500).json({ message: 'Failed to fetch lures' });
  }
});

// Get single lure with details (public)
router.get('/lures/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const [lure] = await db.select().from(lures).where(eq(lures.id, id));
    if (!lure) {
      return res.status(404).json({ message: 'Lure not found' });
    }

    // Get current prices for this lure with source information
    const prices = await db
      .select({
        id: lurePrices.id,
        price: lurePrices.price,
        currency: lurePrices.currency,
        isInStock: lurePrices.isInStock,
        productUrl: lurePrices.productUrl,
        lastChecked: lurePrices.lastChecked,
        sourceName: lureSources.name,
        sourceLogo: lureSources.logo
      })
      .from(lurePrices)
      .leftJoin(lureSources, eq(lurePrices.sourceId, lureSources.id))
      .where(eq(lurePrices.lureId, id))
      .orderBy(lurePrices.price);

    // Format price tracking data for frontend
    const priceTracking = prices.map(p => ({
      id: p.id,
      price: parseFloat(p.price),
      source_name: p.sourceName,
      source_logo: p.sourceLogo,
      url: p.productUrl,
      in_stock: p.isInStock,
      last_checked_at: p.lastChecked,
      currency: p.currency || 'USD'
    }));

    // Calculate cheapest price info
    const inStockPrices = priceTracking.filter(p => p.in_stock);
    const cheapestPrice = inStockPrices.length > 0 ? Math.min(...inStockPrices.map(p => p.price)) : null;
    const cheapestSource = inStockPrices.length > 0 ? 
      inStockPrices.find(p => p.price === cheapestPrice)?.source_name : null;

    // Get recent reviews
    const reviews = await db
      .select()
      .from(lureReviews)
      .where(and(eq(lureReviews.lureId, id), eq(lureReviews.isVerified, true)))
      .orderBy(desc(lureReviews.createdAt))
      .limit(5);

    res.json({
      ...lure,
      prices,
      price_tracking: priceTracking,
      cheapest_price: cheapestPrice,
      cheapest_source: cheapestSource,
      reviews,
      averageRating: reviews.length > 0 
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
        : null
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

    const history = await db
      .select({
        price: lurePriceHistory.price,
        currency: lurePriceHistory.currency,
        priceChange: lurePriceHistory.priceChange,
        percentageChange: lurePriceHistory.percentageChange,
        recordedAt: lurePriceHistory.recordedAt,
        sourceName: lureSources.name
      })
      .from(lurePriceHistory)
      .leftJoin(lureSources, eq(lurePriceHistory.sourceId, lureSources.id))
      .where(and(
        eq(lurePriceHistory.lureId, id),
        sql`${lurePriceHistory.recordedAt} > NOW() - INTERVAL '${days} days'`
      ))
      .orderBy(desc(lurePriceHistory.recordedAt));

    res.json(history);
  } catch (error) {
    console.error('Error fetching price history:', error);
    res.status(500).json({ message: 'Failed to fetch price history' });
  }
});

// Create price alert (authenticated users)
router.post('/lures/:id/price-alerts', requireAuth, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    const { targetPrice } = req.body;
    const userId = req.user!.id;

    const [alert] = await db.insert(lurePriceAlerts).values({
      userId,
      lureId,
      targetPrice
    }).returning();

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

// ===== ADMIN ENDPOINTS =====

// Get all lures for admin (requires admin access)
router.get('/admin/lures', requireAdmin, async (req, res) => {
  try {
    const lures = await db.query.lures.findMany({
      with: {
        prices: true,
        reviews: true
      },
      orderBy: (lures, { desc }) => [desc(lures.createdAt)]
    });

    res.json(lures);
  } catch (error) {
    console.error('Error fetching lures for admin:', error);
    res.status(500).json({ message: 'Failed to fetch lures' });
  }
});

// Create new lure (admin only)
router.post('/admin/lures', requireAdmin, async (req, res) => {
  try {
    const validatedData = insertLureSchema.parse(req.body);
    const [lure] = await db.insert(lures).values(validatedData).returning();
    res.status(201).json(lure);
  } catch (error) {
    console.error('Error creating lure:', error);
    res.status(500).json({ message: 'Failed to create lure' });
  }
});

// Update lure (admin only)
router.put('/admin/lures/:id', requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const validatedData = insertLureSchema.parse(req.body);
    
    const [updatedLure] = await db
      .update(lures)
      .set(validatedData)
      .where(eq(lures.id, id))
      .returning();

    if (!updatedLure) {
      return res.status(404).json({ message: 'Lure not found' });
    }

    res.json(updatedLure);
  } catch (error) {
    console.error('Error updating lure:', error);
    res.status(500).json({ message: 'Failed to update lure' });
  }
});

// Delete lure (admin only)
router.delete('/admin/lures/:id', verifyToken, requireAdmin, async (req, res) => {
  const startTime = Date.now();
  let id: number;
  
  try {
    console.log('🗑️ DELETE /admin/lures/:id endpoint called');
    console.log('🔍 Request params:', req.params);
    console.log('🔍 Request user:', req.user ? { id: req.user.id, username: req.user.username, isAdmin: req.user.isAdmin } : 'No user');
    console.log('🔍 Authorization header:', req.headers.authorization ? 'Present' : 'Missing');
    
    id = parseInt(req.params.id);
    console.log(`🎯 Parsed lure ID: ${id} (type: ${typeof id})`);
    
    if (isNaN(id)) {
      console.log('❌ Invalid lure ID provided');
      return res.status(400).json({ message: 'Invalid lure ID', providedId: req.params.id });
    }

    console.log(`🔍 Checking if lure ${id} exists...`);
    const existingLure = await db.select().from(lures).where(eq(lures.id, id)).limit(1);
    console.log(`📊 Existing lure query result: ${existingLure.length} records found`);
    
    if (existingLure.length === 0) {
      console.log(`❌ Lure ${id} not found in database`);
      return res.status(404).json({ message: 'Lure not found', searchedId: id });
    }

    console.log(`✅ Lure ${id} found:`, { name: existingLure[0].name, brand: existingLure[0].brand });

    // Delete related records first to avoid foreign key constraints
    console.log(`🧹 Deleting related lure prices for lure ${id}...`);
    const deletedPrices = await db.delete(lurePrices).where(eq(lurePrices.lureId, id));
    console.log(`📊 Deleted prices result:`, deletedPrices);

    console.log(`🧹 Deleting related lure price history for lure ${id}...`);
    const deletedHistory = await db.delete(lurePriceHistory).where(eq(lurePriceHistory.lureId, id));
    console.log(`📊 Deleted price history result:`, deletedHistory);

    console.log(`🧹 Deleting related lure reviews for lure ${id}...`);
    const deletedReviews = await db.delete(lureReviews).where(eq(lureReviews.lureId, id));
    console.log(`📊 Deleted reviews result:`, deletedReviews);

    console.log(`🧹 Deleting related lure price alerts for lure ${id}...`);
    const deletedAlerts = await db.delete(lurePriceAlerts).where(eq(lurePriceAlerts.lureId, id));
    console.log(`📊 Deleted price alerts result:`, deletedAlerts);

    // Delete the lure itself
    console.log(`🗑️ Deleting main lure record ${id}...`);
    const deletedLure = await db.delete(lures).where(eq(lures.id, id));
    console.log(`📊 Deleted lure result:`, deletedLure);

    const totalTime = Date.now() - startTime;
    console.log(`✅ Lure ${id} deleted successfully in ${totalTime}ms`);
    
    res.json({ 
      message: 'Lure deleted successfully', 
      deletedId: id,
      deletionStats: {
        prices: deletedPrices,
        priceHistory: deletedHistory,
        reviews: deletedReviews,
        priceAlerts: deletedAlerts,
        mainRecord: deletedLure
      },
      processingTime: totalTime
    });
  } catch (error) {
    const totalTime = Date.now() - startTime;
    console.error('❌ Error deleting lure:', error);
    console.error('❌ Error type:', error.constructor.name);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error stack:', error.stack);
    console.error(`❌ Processing time before error: ${totalTime}ms`);
    
    // Log database connection status
    try {
      const testQuery = await db.execute(sql`SELECT 1 as test`);
      console.log('✅ Database connection test successful:', testQuery);
    } catch (dbError) {
      console.error('❌ Database connection test failed:', dbError);
    }
    
    // Ensure we always send a response and don't crash the server
    if (!res.headersSent) {
      res.status(500).json({ 
        message: 'Failed to delete lure', 
        error: error instanceof Error ? error.message : 'Unknown error',
        errorType: error.constructor.name,
        lureId: id || 'unknown',
        processingTime: totalTime,
        timestamp: new Date().toISOString()
      });
    } else {
      console.log('⚠️ Response already sent, cannot send error response');
    }
  }
});

export { router as lureRoutes };