import express from 'express';
import { db } from '@db';
import { 
  lures, 
  lureCategories, 
  lureBrands, 
  lureImages, 
  lureReviews,
  lureFavorites,
  lurePrices,
  lurePriceHistory,
  lureSources,
  userPriceAlerts
} from '@shared/schema';
import { eq, desc, and, count, sql, asc, like, ilike, inArray } from 'drizzle-orm';
import { isAuthenticated, isAdmin } from '../middleware/auth';

const router = express.Router();

// *** IMPORTANT ***
// Route order matters in Express!
// Put all specific routes BEFORE parameterized routes (/admin before /:slug)
// Otherwise Express will treat "/admin" as a slug

// Helper function to create slug
const createSlug = (text: string) => {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

// Get all lures for admin - IMPORTANT: This must come BEFORE the '/:slug' route
router.get('/admin', async (req, res) => {
  try {
    // Check if user is admin - less strict than middleware to help debug
    if (!req.user || !req.user.isAdmin) {
      console.log('Admin check failed:', { 
        hasUser: !!req.user,
        user: req.user ? { id: req.user.id, username: req.user.username, isAdmin: req.user.isAdmin } : null
      });
      
      // For debugging, return empty array instead of 401
      // This allows us to identify if it's an auth issue or data issue
      return res.status(200).json([]);
    }
    
    // Get all lures with detailed information for admin
    const allLures = await db.select().from(lures);
    
    if (allLures.length === 0) {
      console.log('No lures found in database');
      return res.status(200).json([]);
    }
    
    console.log(`Found ${allLures.length} lures to return`);
    
    // Get categories and brands
    const categories = await db.select().from(lureCategories);
    const brands = await db.select().from(lureBrands);
    
    // Get lure IDs
    const lureIds = allLures.map(lure => lure.id);
    
    // Get review stats for all lures
    const reviewStats = await db
      .select({
        lureId: lureReviews.lureId,
        reviewCount: count(),
        averageRating: sql`AVG(${lureReviews.rating})`,
      })
      .from(lureReviews)
      .where(inArray(lureReviews.lureId, lureIds))
      .groupBy(lureReviews.lureId);
    
    // Get images for all lures
    const images = await db
      .select()
      .from(lureImages)
      .where(inArray(lureImages.lureId, lureIds));
    
    // Map lures with additional information
    const luresWithDetails = allLures.map(lure => {
      const category = categories.find(c => c.id === lure.categoryId);
      const brand = brands.find(b => b.id === lure.brandId);
      const stats = reviewStats.find(s => s.lureId === lure.id);
      const lureImages = images.filter(img => img.lureId === lure.id);
      
      // Find primary image
      const primaryImage = lureImages.find(img => img.isPrimary);
      const featuredImage = primaryImage ? 
        primaryImage.imageUrl : 
        (lureImages.length > 0 ? lureImages[0].imageUrl : null);
      
      return {
        ...lure,
        categoryName: category?.name || null,
        brandName: brand?.name || null,
        reviewCount: stats?.reviewCount || 0,
        averageRating: stats?.averageRating || 0,
        featuredImage,
      };
    });
    
    res.status(200).json(luresWithDetails);
  } catch (error) {
    console.error('Error fetching lures for admin:', error);
    res.status(500).json({ error: 'Failed to fetch lures' });
  }
});

// Get all lures (public)
router.get('/', async (req, res) => {
  try {
    console.log('Starting lures API fetch');

    // Get all lures from DB
    console.log('Fetching lures from DB');
    const allLures = await db.select().from(lures);
    console.log(`Found ${allLures.length} lures`);

    // Get all categories
    console.log('Fetching categories');
    const categories = await db.select().from(lureCategories);
    console.log(`Found ${categories.length} categories`);

    // Get all brands
    console.log('Fetching brands');
    const brands = await db.select().from(lureBrands);
    console.log(`Found ${brands.length} brands`);

    // Get lure IDs for querying related data
    console.log('Getting lure IDs');
    const lureIds = allLures.map(lure => lure.id);
    console.log(`Got ${lureIds.length} lure IDs`);

    // Get images for all lures
    console.log('Fetching lure images');
    let images = [];
    if (lureIds.length > 0) {
      images = await db.select().from(lureImages).where(
        inArray(lureImages.lureId, lureIds)
      );
    }
    console.log(`Found ${images.length} lure images`);

    // Map lures to include category, brand, and images
    const luresWithDetails = allLures.map(lure => {
      const category = categories.find(cat => cat.id === lure.categoryId);
      const brand = brands.find(brand => brand.id === lure.brandId);
      const lureImageList = images.filter(img => img.lureId === lure.id);

      // Find primary image first
      const primaryImage = lureImageList.find(img => img.isPrimary);
      const featuredImage = primaryImage ? 
        primaryImage.imageUrl : 
        (lureImageList.length > 0 ? lureImageList[0].imageUrl : null);

      return {
        ...lure,
        categoryName: category ? category.name : null,
        brandName: brand ? brand.name : null,
        featuredImage,
        images: lureImageList.map(img => img.imageUrl),
      };
    });

    console.log('Successfully prepared lure data');
    console.log('Lures JSON:', JSON.stringify({ lures: luresWithDetails }, null, 2));
    res.status(200).json({ lures: luresWithDetails });
  } catch (error) {
    console.error('Error fetching lures:', error);
    res.status(500).json({ error: 'Failed to fetch lures' });
  }
});

// Get lure categories (public)
router.get('/categories', async (req, res) => {
  try {
    const categories = await db.select().from(lureCategories)
      .where(eq(lureCategories.isActive, true))
      .orderBy(asc(lureCategories.order));

    res.status(200).json(categories);
  } catch (error) {
    console.error('Error fetching lure categories:', error);
    res.status(500).json({ error: 'Failed to fetch lure categories' });
  }
});

// Get lure brands (public)
router.get('/brands', async (req, res) => {
  try {
    const brands = await db.select().from(lureBrands)
      .where(eq(lureBrands.isActive, true))
      .orderBy(asc(lureBrands.order));

    res.status(200).json(brands);
  } catch (error) {
    console.error('Error fetching lure brands:', error);
    res.status(500).json({ error: 'Failed to fetch lure brands' });
  }
});

// Get single lure details by slug (public)
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    // Get the lure by slug
    const [lure] = await db.select().from(lures).where(eq(lures.slug, slug));

    if (!lure) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    // Get the category
    let categoryName = null;
    if (lure.categoryId) {
      const [category] = await db.select().from(lureCategories)
        .where(eq(lureCategories.id, lure.categoryId));
      categoryName = category?.name;
    }
    
    // Get the brand
    let brandName = null;
    if (lure.brandId) {
      const [brand] = await db.select().from(lureBrands)
        .where(eq(lureBrands.id, lure.brandId));
      brandName = brand?.name;
    }
    
    // Get lure images
    const images = await db.select().from(lureImages)
      .where(eq(lureImages.lureId, lure.id))
      .orderBy(desc(lureImages.isPrimary), asc(lureImages.order));
    
    // Find primary image
    const primaryImage = images.find(img => img.isPrimary);
    const featuredImage = primaryImage ? 
      primaryImage.imageUrl : 
      (images.length > 0 ? images[0].imageUrl : null);
    
    // Get average rating and review count
    const [reviewStats] = await db
      .select({
        reviewCount: count(),
        averageRating: sql`AVG(${lureReviews.rating})`,
      })
      .from(lureReviews)
      .where(eq(lureReviews.lureId, lure.id));
    
    // Get favorite count
    const [favoriteStats] = await db
      .select({
        favoriteCount: count(),
      })
      .from(lureFavorites)
      .where(eq(lureFavorites.lureId, lure.id));
    
    // Update view count
    await db.update(lures)
      .set({ viewCount: (lure.viewCount || 0) + 1 })
      .where(eq(lures.id, lure.id));
    
    // Get price tracking data
    const prices = await db
      .select({
        price: lurePrices.price,
        url: lurePrices.url,
        inStock: lurePrices.inStock,
        lastCheckedAt: lurePrices.lastCheckedAt,
        lowestPriceEver: lurePrices.lowestPriceEver,
        sourceId: lurePrices.sourceId,
        sourceName: lureSources.name,
        sourceLogo: lureSources.logoUrl
      })
      .from(lurePrices)
      .innerJoin(lureSources, eq(lurePrices.sourceId, lureSources.id))
      .where(eq(lurePrices.lureId, lure.id))
      .orderBy(asc(lurePrices.price));
    
    // Get price history
    const history = await db
      .select({
        price: lurePriceHistory.price,
        recordedAt: lurePriceHistory.recordedAt,
        inStock: lurePriceHistory.inStock,
        sourceId: lurePriceHistory.sourceId,
        sourceName: lureSources.name
      })
      .from(lurePriceHistory)
      .innerJoin(lureSources, eq(lurePriceHistory.sourceId, lureSources.id))
      .where(eq(lurePriceHistory.lureId, lure.id))
      .orderBy(desc(lurePriceHistory.recordedAt))
      .limit(100); // Limit to most recent 100 records
    
    // Calculate the lowest price ever
    const lowestPrice = prices.length > 0 
      ? prices.reduce((min, p) => (Number(p.price) < min ? Number(p.price) : min), Number(prices[0].price))
      : null;
    
    // Calculate the highest price ever
    const highestPrice = prices.length > 0 && history.length > 0
      ? Math.max(
          ...prices.map(p => Number(p.price)),
          ...history.map(h => Number(h.price))
        )
      : null;
    
    // Group price history by source for charting
    const historyBySource = {};
    
    history.forEach(record => {
      const sourceName = record.sourceName;
      if (!historyBySource[sourceName]) {
        historyBySource[sourceName] = [];
      }
      
      historyBySource[sourceName].push({
        date: record.recordedAt.toISOString(),
        price: Number(record.price)
      });
    });
    
    // Sort each source's history by date
    Object.keys(historyBySource).forEach(source => {
      historyBySource[source].sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
    });

    // Combine all details
    const lureDetails = {
      ...lure,
      categoryName,
      brandName,
      featuredImage,
      images: images.map(img => img.imageUrl),
      reviewCount: reviewStats?.reviewCount || 0,
      averageRating: reviewStats?.averageRating || 0,
      favoriteCount: favoriteStats?.favoriteCount || 0,
      // Price tracking data
      prices,
      currentLowestPrice: prices.length > 0 ? prices[0] : null,
      lowestPriceEver: lowestPrice,
      highestPriceEver: highestPrice,
      priceHistory: history,
      historyBySource,
      hasPriceData: prices.length > 0
    };
    
    res.status(200).json(lureDetails);
  } catch (error) {
    console.error('Error fetching lure details:', error);
    res.status(500).json({ error: 'Failed to fetch lure details' });
  }
});

// Legacy ID-based route
router.get('/by-id/:id', async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);

    // Get the lure
    const [lure] = await db.select().from(lures).where(eq(lures.id, lureId));

    if (!lure) {
      return res.status(404).json({ error: 'Lure not found' });
    }

    // Get the category
    let categoryName = null;
    if (lure.categoryId) {
      const [category] = await db.select().from(lureCategories)
        .where(eq(lureCategories.id, lure.categoryId));
      categoryName = category?.name;
    }

    // Get the brand
    let brandName = null;
    if (lure.brandId) {
      const [brand] = await db.select().from(lureBrands)
        .where(eq(lureBrands.id, lure.brandId));
      brandName = brand?.name;
    }

    // Get lure images
    const images = await db.select().from(lureImages)
      .where(eq(lureImages.lureId, lureId))
      .orderBy(desc(lureImages.isPrimary), asc(lureImages.order));

    // Find primary image
    const primaryImage = images.find(img => img.isPrimary);
    const featuredImage = primaryImage ? 
      primaryImage.imageUrl : 
      (images.length > 0 ? images[0].imageUrl : null);

    // Get average rating and review count
    const [reviewStats] = await db
      .select({
        reviewCount: count(),
        averageRating: sql`AVG(${lureReviews.rating})`,
      })
      .from(lureReviews)
      .where(eq(lureReviews.lureId, lureId));

    // Get favorite count
    const [favoriteStats] = await db
      .select({
        favoriteCount: count(),
      })
      .from(lureFavorites)
      .where(eq(lureFavorites.lureId, lureId));

    // Update view count
    await db.update(lures)
      .set({ viewCount: (lure.viewCount || 0) + 1 })
      .where(eq(lures.id, lureId));

    // Get price tracking data
    const prices = await db
      .select({
        price: lurePrices.price,
        url: lurePrices.url,
        inStock: lurePrices.inStock,
        lastCheckedAt: lurePrices.lastCheckedAt,
        lowestPriceEver: lurePrices.lowestPriceEver,
        sourceId: lurePrices.sourceId,
        sourceName: lureSources.name,
        sourceLogo: lureSources.logoUrl
      })
      .from(lurePrices)
      .innerJoin(lureSources, eq(lurePrices.sourceId, lureSources.id))
      .where(eq(lurePrices.lureId, lureId))
      .orderBy(asc(lurePrices.price));
    
    // Get price history
    const history = await db
      .select({
        price: lurePriceHistory.price,
        recordedAt: lurePriceHistory.recordedAt,
        inStock: lurePriceHistory.inStock,
        sourceId: lurePriceHistory.sourceId,
        sourceName: lureSources.name
      })
      .from(lurePriceHistory)
      .innerJoin(lureSources, eq(lurePriceHistory.sourceId, lureSources.id))
      .where(eq(lurePriceHistory.lureId, lureId))
      .orderBy(desc(lurePriceHistory.recordedAt))
      .limit(100); // Limit to most recent 100 records
    
    // Calculate the lowest price ever
    const lowestPrice = prices.length > 0 
      ? prices.reduce((min, p) => (Number(p.price) < min ? Number(p.price) : min), Number(prices[0].price))
      : null;
    
    // Calculate the highest price ever
    const highestPrice = prices.length > 0 && history.length > 0
      ? Math.max(
          ...prices.map(p => Number(p.price)),
          ...history.map(h => Number(h.price))
        )
      : null;
    
    // Group price history by source for charting
    const historyBySource = {};
    
    history.forEach(record => {
      const sourceName = record.sourceName;
      if (!historyBySource[sourceName]) {
        historyBySource[sourceName] = [];
      }
      
      historyBySource[sourceName].push({
        date: record.recordedAt.toISOString(),
        price: Number(record.price)
      });
    });
    
    // Sort each source's history by date
    Object.keys(historyBySource).forEach(source => {
      historyBySource[source].sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
    });

    // Combine all details
    const lureDetails = {
      ...lure,
      categoryName,
      brandName,
      featuredImage,
      images: images.map(img => img.imageUrl),
      reviewCount: reviewStats?.reviewCount || 0,
      averageRating: reviewStats?.averageRating || 0,
      favoriteCount: favoriteStats?.favoriteCount || 0,
      // Price tracking data
      prices,
      currentLowestPrice: prices.length > 0 ? prices[0] : null,
      lowestPriceEver: lowestPrice,
      highestPriceEver: highestPrice,
      priceHistory: history,
      historyBySource,
      hasPriceData: prices.length > 0
    };
    
    res.status(200).json(lureDetails);
  } catch (error) {
    console.error('Error fetching lure details:', error);
    res.status(500).json({ error: 'Failed to fetch lure details' });
  }
});

// Get related lures (same category)
router.get('/related/:id', async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);

    // Get the current lure to find its category
    const [currentLure] = await db.select().from(lures).where(eq(lures.id, lureId));

    if (!currentLure) {
      return res.status(404).json({ error: 'Lure not found' });
    }

    // If no category, return empty array
    if (!currentLure.categoryId) {
      return res.status(200).json([]);
    }

    // Get related lures (same category, exclude current)
    const relatedLures = await db.select().from(lures)
      .where(and(
        eq(lures.categoryId, currentLure.categoryId),
        sql`${lures.id} != ${lureId}`
      ))
      .limit(4);

    // For each related lure, get the primary image
    const lureIds = relatedLures.map(lure => lure.id);
    let images = [];
    if (lureIds.length > 0) {
      images = await db.select().from(lureImages)
        .where(inArray(lureImages.lureId, lureIds))
        .orderBy(desc(lureImages.isPrimary));
    }

    // Get category info
    const [category] = await db.select().from(lureCategories)
      .where(eq(lureCategories.id, currentLure.categoryId));

    // Get price data for related lures
    const prices = lureIds.length > 0 
      ? await db
          .select({
            lureId: lurePrices.lureId,
            minPrice: sql`MIN(${lurePrices.price})`,
            sourcesCount: sql`COUNT(DISTINCT ${lurePrices.sourceId})`
          })
          .from(lurePrices)
          .where(inArray(lurePrices.lureId, lureIds))
          .groupBy(lurePrices.lureId)
      : [];

    // Combine details for all related lures
    const relatedWithDetails = relatedLures.map(lure => {
      const lureImages = images.filter(img => img.lureId === lure.id);
      const primaryImage = lureImages.find(img => img.isPrimary);
      const featuredImage = primaryImage ? 
        primaryImage.imageUrl : 
        (lureImages.length > 0 ? lureImages[0].imageUrl : null);

      // Get price data
      const priceData = prices.find(p => p.lureId === lure.id);

      return {
        ...lure,
        categoryName: category?.name || null,
        featuredImage,
        minPrice: priceData?.minPrice || null,
        sourcesCount: priceData?.sourcesCount || 0,
        hasPriceData: !!priceData
      };
    });

    res.status(200).json(relatedWithDetails);
  } catch (error) {
    console.error('Error fetching related lures:', error);
    res.status(500).json({ error: 'Failed to fetch related lures' });
  }
});

// The following routes require authentication

// Add lure to favorites
router.post('/:id/favorite', isAuthenticated, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    const userId = req.user!.id;

    // Check if already favorited
    const [existing] = await db.select().from(lureFavorites)
      .where(and(
        eq(lureFavorites.lureId, lureId),
        eq(lureFavorites.userId, userId)
      ));

    if (existing) {
      return res.status(400).json({ error: 'Lure already in favorites' });
    }

    // Add to favorites
    await db.insert(lureFavorites).values({
      lureId,
      userId,
    });

    res.status(200).json({ success: true, message: 'Added to favorites' });
  } catch (error) {
    console.error('Error adding lure to favorites:', error);
    res.status(500).json({ error: 'Failed to add lure to favorites' });
  }
});

// Remove lure from favorites
router.delete('/:id/favorite', isAuthenticated, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    const userId = req.user!.id;

    // Delete from favorites
    await db.delete(lureFavorites)
      .where(and(
        eq(lureFavorites.lureId, lureId),
        eq(lureFavorites.userId, userId)
      ));

    res.status(200).json({ success: true, message: 'Removed from favorites' });
  } catch (error) {
    console.error('Error removing lure from favorites:', error);
    res.status(500).json({ error: 'Failed to remove lure from favorites' });
  }
});

// Get current user's favorite lures
router.get('/favorites/user', isAuthenticated, async (req, res) => {
  try {
    const userId = req.user!.id;

    // Get favorites for the current user
    const favorites = await db.select().from(lureFavorites)
      .where(eq(lureFavorites.userId, userId))
      .orderBy(desc(lureFavorites.createdAt));

    // Get lure IDs from favorites
    const lureIds = favorites.map(fav => fav.lureId);

    // Get the lures
    let favoriteLures = [];
    if (lureIds.length > 0) {
      favoriteLures = await db.select().from(lures)
        .where(inArray(lures.id, lureIds));
    }

    // Get category IDs
    const categoryIds = favoriteLures
      .map(lure => lure.categoryId)
      .filter(Boolean) as number[];

    // Get categories
    const categories = categoryIds.length > 0
      ? await db.select().from(lureCategories)
          .where(inArray(lureCategories.id, categoryIds))
      : [];

    // Get images
    let images = [];
    if (lureIds.length > 0) {
      images = await db.select().from(lureImages)
        .where(inArray(lureImages.lureId, lureIds));
    }

    // Get price data for favorite lures
    const prices = lureIds.length > 0 
      ? await db
          .select({
            lureId: lurePrices.lureId,
            minPrice: sql`MIN(${lurePrices.price})`,
            sourcesCount: sql`COUNT(DISTINCT ${lurePrices.sourceId})`
          })
          .from(lurePrices)
          .where(inArray(lurePrices.lureId, lureIds))
          .groupBy(lurePrices.lureId)
      : [];

    // Combine details
    const luresWithDetails = favoriteLures.map(lure => {
      const category = lure.categoryId 
        ? categories.find(cat => cat.id === lure.categoryId) 
        : null;

      const lureImageList = images.filter(img => img.lureId === lure.id);
      const primaryImage = lureImageList.find(img => img.isPrimary);
      const featuredImage = primaryImage ? 
        primaryImage.imageUrl : 
        (lureImageList.length > 0 ? lureImageList[0].imageUrl : null);

      // Get price data
      const priceData = prices.find(p => p.lureId === lure.id);

      return {
        ...lure,
        categoryName: category ? category.name : null,
        featuredImage,
        images: lureImageList.map(img => img.imageUrl),
        favoriteDate: favorites.find(fav => fav.lureId === lure.id)?.createdAt,
        // Price data
        minPrice: priceData?.minPrice || null,
        sourcesCount: priceData?.sourcesCount || 0,
        hasPriceData: !!priceData
      };
    });

    res.status(200).json(luresWithDetails);
  } catch (error) {
    console.error('Error fetching favorite lures:', error);
    res.status(500).json({ error: 'Failed to fetch favorite lures' });
  }
});



// Create a new lure
router.post('/', isAdmin, async (req, res) => {
  try {
    const { 
      name, 
      description, 
      categoryId, 
      brandId, 
      manufacturer,
      price,
      size,
      weight,
      color,
      hookSize,
      material,
      buyUrl,
      articleUrl,
      featured,
    } = req.body;

    // Validate required fields
    if (!name || !description) {
      return res.status(400).json({ error: 'Name and description are required' });
    }

    // Generate slug
    const slug = createSlug(name);

    // Insert new lure
    const [newLure] = await db.insert(lures).values({
      name,
      slug,
      description,
      categoryId: categoryId || null,
      brandId: brandId || null,
      manufacturer: manufacturer || null,
      price: price || null,
      size: size || null,
      weight: weight || null,
      color: color || null,
      hookSize: hookSize || null,
      material: material || null,
      buyUrl: buyUrl || null,
      articleUrl: articleUrl || null,
      featured: featured === true,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: req.user!.id,
    }).returning();

    res.status(201).json(newLure);
  } catch (error) {
    console.error('Error creating lure:', error);
    res.status(500).json({ error: 'Failed to create lure' });
  }
});

// Update a lure
router.put('/:id', isAdmin, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    const { 
      name, 
      description, 
      categoryId, 
      brandId, 
      manufacturer,
      price,
      size,
      weight,
      color,
      hookSize,
      material,
      buyUrl,
      articleUrl,
      featured,
    } = req.body;

    // Validate required fields
    if (!name || !description) {
      return res.status(400).json({ error: 'Name and description are required' });
    }

    // Update lure
    const [updatedLure] = await db.update(lures)
      .set({
        name,
        description,
        categoryId: categoryId || null,
        brandId: brandId || null,
        manufacturer: manufacturer || null,
        price: price || null,
        size: size || null,
        weight: weight || null,
        color: color || null,
        hookSize: hookSize || null,
        material: material || null,
        buyUrl: buyUrl || null,
        articleUrl: articleUrl || null,
        featured: featured === true,
        updatedAt: new Date(),
        updatedBy: req.user!.id,
      })
      .where(eq(lures.id, lureId))
      .returning();

    if (!updatedLure) {
      return res.status(404).json({ error: 'Lure not found' });
    }

    res.status(200).json(updatedLure);
  } catch (error) {
    console.error('Error updating lure:', error);
    res.status(500).json({ error: 'Failed to update lure' });
  }
});

// Delete a lure
router.delete('/:id', isAdmin, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);

    // Delete lure
    await db.delete(lures).where(eq(lures.id, lureId));

    res.status(200).json({ success: true, message: 'Lure deleted successfully' });
  } catch (error) {
    console.error('Error deleting lure:', error);
    res.status(500).json({ error: 'Failed to delete lure' });
  }
});

// Add an image to a lure
router.post('/:id/images', isAdmin, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    const { imageUrl, isPrimary, title, description } = req.body;

    if (!imageUrl) {
      return res.status(400).json({ error: 'Image URL is required' });
    }

    // If setting as primary, update all other images
    if (isPrimary) {
      await db.update(lureImages)
        .set({ isPrimary: false })
        .where(eq(lureImages.lureId, lureId));
    }

    // Get current max order
    const [maxOrder] = await db.select({
      maxOrder: sql`MAX(${lureImages.order})`
    }).from(lureImages).where(eq(lureImages.lureId, lureId));

    const nextOrder = maxOrder ? (maxOrder.maxOrder || 0) + 1 : 0;

    // Insert new image
    const [newImage] = await db.insert(lureImages).values({
      lureId,
      imageUrl,
      isPrimary: isPrimary === true,
      order: nextOrder,
      title: title || null,
      description: description || null,
      uploadedBy: req.user!.id,
      createdAt: new Date(),
    }).returning();

    res.status(201).json(newImage);
  } catch (error) {
    console.error('Error adding lure image:', error);
    res.status(500).json({ error: 'Failed to add lure image' });
  }
});

// Delete a lure image
router.delete('/images/:imageId', isAdmin, async (req, res) => {
  try {
    const imageId = parseInt(req.params.imageId);

    // Delete image
    await db.delete(lureImages).where(eq(lureImages.id, imageId));
    
    res.status(200).json({ success: true, message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Error deleting lure image:', error);
    res.status(500).json({ error: 'Failed to delete lure image' });
  }
});

// PRICE ALERT ROUTES (Merged from price-tracker)

// Create a price alert for a lure
router.post('/:id/price-alert', isAuthenticated, async (req, res) => {
  try {
    const lureId = parseInt(req.params.id);
    const userId = req.user!.id;
    const { 
      targetPrice, 
      specificSourceId = null,
      emailAlert = true,
      smsAlert = false,
      pushAlert = true,
      anySource = true
    } = req.body;

    // Validate required fields
    if (!targetPrice) {
      return res.status(400).json({ error: 'Target price is required' });
    }

    // Check if lure exists
    const [lure] = await db.select().from(lures).where(eq(lures.id, lureId));
    if (!lure) {
      return res.status(404).json({ error: 'Lure not found' });
    }

    // Check if alert already exists
    const [existingAlert] = await db.select().from(userPriceAlerts)
      .where(and(
        eq(userPriceAlerts.userId, userId),
        eq(userPriceAlerts.lureId, lureId)
      ));

    if (existingAlert) {
      // Update existing alert
      const [updatedAlert] = await db.update(userPriceAlerts)
        .set({
          targetPrice: targetPrice.toString(),
          specificSourceId: specificSourceId ? parseInt(specificSourceId) : null,
          emailAlert,
          smsAlert,
          pushAlert,
          anySource: anySource || !specificSourceId,
          updatedAt: new Date(),
        })
        .where(and(
          eq(userPriceAlerts.userId, userId),
          eq(userPriceAlerts.lureId, lureId)
        ))
        .returning();

      res.status(200).json(updatedAlert);
    } else {
      // Create new alert
      const [newAlert] = await db.insert(userPriceAlerts).values({
        userId,
        lureId,
        targetPrice: targetPrice.toString(),
        specificSourceId: specificSourceId ? parseInt(specificSourceId) : null,
        emailAlert,
        smsAlert,
        pushAlert,
        anySource: anySource || !specificSourceId,
        createdAt: new Date(),
        updatedAt: new Date(),
      }).returning();

      res.status(201).json(newAlert);
    }
  } catch (error) {
    console.error('Error creating price alert:', error);
    res.status(500).json({ error: 'Failed to create price alert' });
  }
});

// Get user's price alerts
router.get('/price-alerts', isAuthenticated, async (req, res) => {
  try {
    const userId = req.user!.id;

    // Get the user's price alerts
    const alerts = await db.select({
      id: userPriceAlerts.id,
      lureId: userPriceAlerts.lureId,
      targetPrice: userPriceAlerts.targetPrice,
      specificSourceId: userPriceAlerts.specificSourceId,
      emailAlert: userPriceAlerts.emailAlert,
      smsAlert: userPriceAlerts.smsAlert,
      pushAlert: userPriceAlerts.pushAlert,
      anySource: userPriceAlerts.anySource,
      createdAt: userPriceAlerts.createdAt,
      updatedAt: userPriceAlerts.updatedAt,
      lureName: lures.name,
      lureSlug: lures.slug,
      lureImage: lureImages.imageUrl,
    })
    .from(userPriceAlerts)
    .innerJoin(lures, eq(userPriceAlerts.lureId, lures.id))
    .leftJoin(lureImages, and(
      eq(lureImages.lureId, lures.id),
      eq(lureImages.isPrimary, true)
    ))
    .where(eq(userPriceAlerts.userId, userId))
    .orderBy(desc(userPriceAlerts.createdAt));

    // Get source details for alerts with specific sources
    const sourceIds = alerts
      .filter(alert => alert.specificSourceId !== null)
      .map(alert => alert.specificSourceId as number);

    let sources: any[] = [];
    if (sourceIds.length > 0) {
      sources = await db.select().from(lureSources)
        .where(inArray(lureSources.id, sourceIds));
    }

    // Combine all data
    const alertsWithDetails = alerts.map(alert => {
      const source = alert.specificSourceId 
        ? sources.find(s => s.id === alert.specificSourceId) 
        : null;

      return {
        ...alert,
        sourceName: source?.name || null,
        sourceLogo: source?.logoUrl || null,
      };
    });

    res.status(200).json(alertsWithDetails);
  } catch (error) {
    console.error('Error fetching price alerts:', error);
    res.status(500).json({ error: 'Failed to fetch price alerts' });
  }
});

// Delete a price alert
router.delete('/price-alerts/:alertId', isAuthenticated, async (req, res) => {
  try {
    const alertId = parseInt(req.params.alertId);
    const userId = req.user!.id;

    // Check if alert exists and belongs to user
    const [alert] = await db.select().from(userPriceAlerts)
      .where(and(
        eq(userPriceAlerts.id, alertId),
        eq(userPriceAlerts.userId, userId)
      ));

    if (!alert) {
      return res.status(404).json({ error: 'Price alert not found' });
    }

    // Delete alert
    await db.delete(userPriceAlerts)
      .where(eq(userPriceAlerts.id, alertId));

    res.status(200).json({ success: true, message: 'Price alert deleted successfully' });
  } catch (error) {
    console.error('Error deleting price alert:', error);
    res.status(500).json({ error: 'Failed to delete price alert' });
  }
});

// Export router
export default router;