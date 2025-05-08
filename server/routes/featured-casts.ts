import express from 'express';
import { db } from '@db/index';
import { 
  casts, 
  featuredCasts, 
  creators, 
  categories,
  users,
  featuredCastPromotionSettings,
  bassCoinsBalance,
  bassCoinsTransactions
} from '@db/schema';
import { eq, sql, desc, asc, like, and, or, inArray, isNull, lt, gt, gte } from 'drizzle-orm';
import { isAuthenticated } from '../middleware/auth';
import { checkPermission } from '../middleware/check-permission';

const router = express.Router();

// Get featured casts for public view (ordered by position)
router.get('/api/featured-casts', async (req, res) => {
  try {
    // Use the same direct join approach as the admin endpoint
    const featured = await db
      .select({
        id: featuredCasts.id,
        castId: featuredCasts.castId,
        position: featuredCasts.position,
        createdAt: featuredCasts.createdAt,
        updatedAt: featuredCasts.updatedAt,
        cast: {
          id: casts.id,
          title: casts.title,
          url: casts.url,
          description: casts.description,
          thumbnailUrl: casts.thumbnailUrl,
          createdAt: casts.createdAt,
          categoryId: casts.categoryId,
          creatorId: casts.creatorId,
          userId: casts.userId
        }
      })
      .from(featuredCasts)
      .innerJoin(casts, eq(featuredCasts.castId, casts.id))
      .orderBy(asc(featuredCasts.position));

    // Get additional data for each cast
    const featuredWithDetails = await Promise.all(
      featured.map(async (item) => {
        let creator = null;
        let category = null;
        
        if (item.cast.creatorId) {
          const [creatorData] = await db
            .select()
            .from(creators)
            .where(eq(creators.id, item.cast.creatorId));
          creator = creatorData || null;
        }
        
        if (item.cast.categoryId) {
          const [categoryData] = await db
            .select()
            .from(categories)
            .where(eq(categories.id, item.cast.categoryId));
          category = categoryData || null;
        }
        
        return {
          ...item,
          cast: {
            ...item.cast,
            creator,
            category
          }
        };
      })
    );

    res.json(featuredWithDetails);
  } catch (error) {
    console.error('Error fetching featured casts:', error);
    res.status(500).json({ error: 'Failed to fetch featured casts' });
  }
});

// Admin: Get all casts with search and pagination (for admin featured cast management)
router.get('/api/admin/featured-casts/all-casts', checkPermission('feature', 'manage-content'), async (req, res) => {
  try {
    const search = (req.query.search as string) || '';
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 50;
    const categoryId = parseInt(req.query.categoryId as string) || undefined;
    const offset = (page - 1) * perPage;

    // Build where clause based on search parameters
    let whereConditions = [];

    if (search) {
      whereConditions.push(
        or(
          like(casts.title, `%${search}%`),
          like(casts.description, `%${search}%`),
          // Join with creators and search by creator name
          sql`EXISTS (
            SELECT 1 FROM ${creators}
            WHERE ${creators.id} = ${casts.creatorId}
            AND (
              ${like(creators.creator_channel_name, `%${search}%`)} OR
              ${like(creators.creator_channel_description, `%${search}%`)}
            )
          )`,
          // Join with categories and search by category name
          sql`EXISTS (
            SELECT 1 FROM ${categories}
            WHERE ${categories.id} = ${casts.categoryId}
            AND ${like(categories.name, `%${search}%`)}
          )`
        )
      );
    }

    if (categoryId) {
      whereConditions.push(eq(casts.categoryId, categoryId));
    }

    const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

    // Get total count for pagination
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(casts)
      .where(whereClause);

    // Get casts with related information using direct queries instead of relational approach
    const allCasts = await db
      .select({
        id: casts.id,
        title: casts.title,
        url: casts.url,
        description: casts.description,
        thumbnailUrl: casts.thumbnailUrl,
        createdAt: casts.createdAt,
        categoryId: casts.categoryId,
        creatorId: casts.creatorId,
        userId: casts.userId
      })
      .from(casts)
      .where(whereClause || undefined)
      .limit(perPage)
      .offset(offset)
      .orderBy(desc(casts.createdAt));
      
    // Fetch related data for each cast
    const castsWithRelations = await Promise.all(
      allCasts.map(async (cast) => {
        let creator = null;
        let category = null;
        let user = null;
        
        if (cast.creatorId) {
          const [creatorData] = await db
            .select()
            .from(creators)
            .where(eq(creators.id, cast.creatorId));
          creator = creatorData || null;
        }
        
        if (cast.categoryId) {
          const [categoryData] = await db
            .select()
            .from(categories)
            .where(eq(categories.id, cast.categoryId));
          category = categoryData || null;
        }
        
        if (cast.userId) {
          const [userData] = await db
            .select()
            .from(users)
            .where(eq(users.id, cast.userId));
          user = userData || null;
        }
        
        return {
          ...cast,
          creator,
          category,
          user
        };
      })
    );

    // Get IDs of featured casts for marking
    const featuredCastIds = await db
      .select({ castId: featuredCasts.castId })
      .from(featuredCasts);

    const featuredIds = featuredCastIds.map(f => f.castId);

    // Add a flag to indicate which casts are already featured
    const castsWithFeaturedFlag = castsWithRelations.map(cast => ({
      ...cast,
      isFeatured: featuredIds.includes(cast.id)
    }));

    res.json({
      casts: castsWithFeaturedFlag,
      pagination: {
        total: Number(count),
        page,
        perPage,
        totalPages: Math.ceil(Number(count) / perPage)
      }
    });
  } catch (error) {
    console.error('Error fetching casts for admin:', error);
    res.status(500).json({ error: 'Failed to fetch casts' });
  }
});

// Admin: Get current featured casts (for admin view)
router.get('/api/admin/featured-casts', checkPermission('feature', 'manage-content'), async (req, res) => {
  try {
    // Use a direct join to get the featured casts with related cast info
    const featured = await db
      .select({
        id: featuredCasts.id,
        castId: featuredCasts.castId,
        position: featuredCasts.position,
        createdAt: featuredCasts.createdAt,
        updatedAt: featuredCasts.updatedAt,
        cast: {
          id: casts.id,
          title: casts.title,
          url: casts.url,
          description: casts.description,
          thumbnailUrl: casts.thumbnailUrl,
          createdAt: casts.createdAt,
          categoryId: casts.categoryId,
          creatorId: casts.creatorId,
          userId: casts.userId
        }
      })
      .from(featuredCasts)
      .innerJoin(casts, eq(featuredCasts.castId, casts.id))
      .orderBy(asc(featuredCasts.position));

    // Now get additional data for each cast
    const featuredWithDetails = await Promise.all(
      featured.map(async (item) => {
        let creator = null;
        let category = null;
        
        if (item.cast.creatorId) {
          const [creatorData] = await db
            .select()
            .from(creators)
            .where(eq(creators.id, item.cast.creatorId));
          creator = creatorData || null;
        }
        
        if (item.cast.categoryId) {
          const [categoryData] = await db
            .select()
            .from(categories)
            .where(eq(categories.id, item.cast.categoryId));
          category = categoryData || null;
        }
        
        return {
          ...item,
          cast: {
            ...item.cast,
            creator,
            category
          }
        };
      })
    );

    res.json(featuredWithDetails);
  } catch (error) {
    console.error('Error fetching featured casts for admin:', error);
    res.status(500).json({ error: 'Failed to fetch featured casts' });
  }
});

// Admin: Update featured casts (replace all with new ordering)
router.post('/api/admin/featured-casts', checkPermission('feature', 'manage-content'), async (req, res) => {
  try {
    const { featuredCasts: newFeatured } = req.body;

    if (!Array.isArray(newFeatured)) {
      return res.status(400).json({ error: 'Featured casts must be an array' });
    }

    // Validate the array isn't too large
    if (newFeatured.length > 10) {
      return res.status(400).json({ error: 'Maximum of 10 featured casts allowed' });
    }

    // Validate that all cast IDs exist
    const castIds = newFeatured.map(item => item.castId);
    const existingCasts = await db
      .select({ id: casts.id })
      .from(casts)
      .where(inArray(casts.id, castIds));

    if (existingCasts.length !== castIds.length) {
      return res.status(400).json({ error: 'One or more cast IDs do not exist' });
    }

    // Transaction to replace all featured casts
    await db.transaction(async (tx) => {
      // Delete all existing featured casts
      await tx.delete(featuredCasts);

      // Insert new featured casts with positions
      if (newFeatured.length > 0) {
        await tx.insert(featuredCasts).values(
          newFeatured.map((item, index) => ({
            castId: item.castId,
            position: index + 1
          }))
        );
      }
    });

    // Return the updated list using the same approach as the GET endpoint
    const updated = await db
      .select({
        id: featuredCasts.id,
        castId: featuredCasts.castId,
        position: featuredCasts.position,
        createdAt: featuredCasts.createdAt,
        updatedAt: featuredCasts.updatedAt,
        cast: {
          id: casts.id,
          title: casts.title,
          url: casts.url,
          description: casts.description,
          thumbnailUrl: casts.thumbnailUrl,
          createdAt: casts.createdAt,
          categoryId: casts.categoryId,
          creatorId: casts.creatorId,
          userId: casts.userId
        }
      })
      .from(featuredCasts)
      .innerJoin(casts, eq(featuredCasts.castId, casts.id))
      .orderBy(asc(featuredCasts.position));

    // Get additional data for each cast
    const updatedWithDetails = await Promise.all(
      updated.map(async (item) => {
        let creator = null;
        let category = null;
        
        if (item.cast.creatorId) {
          const [creatorData] = await db
            .select()
            .from(creators)
            .where(eq(creators.id, item.cast.creatorId));
          creator = creatorData || null;
        }
        
        if (item.cast.categoryId) {
          const [categoryData] = await db
            .select()
            .from(categories)
            .where(eq(categories.id, item.cast.categoryId));
          category = categoryData || null;
        }
        
        return {
          ...item,
          cast: {
            ...item.cast,
            creator,
            category
          }
        };
      })
    );

    res.json(updatedWithDetails);
  } catch (error) {
    console.error('Error updating featured casts:', error);
    res.status(500).json({ error: 'Failed to update featured casts' });
  }
});

//
// Featured Cast Promotion Routes
//

// Get promotion settings for public display
router.get('/api/featured-casts/promotion-settings', async (req, res) => {
  try {
    const [settings] = await db
      .select({
        hours24Price: featuredCastPromotionSettings.hours24Price,
        hours48Price: featuredCastPromotionSettings.hours48Price,
        hours72Price: featuredCastPromotionSettings.hours72Price,
        isActive: featuredCastPromotionSettings.isActive,
        maxFeaturedCasts: featuredCastPromotionSettings.maxFeaturedCasts
      })
      .from(featuredCastPromotionSettings)
      .where(eq(featuredCastPromotionSettings.isActive, true))
      .limit(1);

    if (!settings) {
      return res.status(404).json({ error: 'Promotion settings not found' });
    }

    res.json(settings);
  } catch (error) {
    console.error('Error fetching promotion settings:', error);
    res.status(500).json({ error: 'Failed to fetch promotion settings' });
  }
});

// Admin: Get promotion settings
router.get('/api/admin/featured-casts/promotion-settings', checkPermission('feature', 'manage-content'), async (req, res) => {
  try {
    const [settings] = await db
      .select()
      .from(featuredCastPromotionSettings)
      .limit(1);

    if (!settings) {
      return res.status(404).json({ error: 'Promotion settings not found' });
    }

    // Get count of current paid featured casts
    const currentPaidCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(featuredCasts)
      .where(and(
        eq(featuredCasts.isPaid, true),
        gt(featuredCasts.expiresAt, new Date())
      ));

    res.json({
      ...settings,
      currentPaidCount: Number(currentPaidCount[0].count) || 0
    });
  } catch (error) {
    console.error('Error fetching promotion settings:', error);
    res.status(500).json({ error: 'Failed to fetch promotion settings' });
  }
});

// Admin: Update promotion settings
router.put('/api/admin/featured-casts/promotion-settings', checkPermission('feature', 'manage-content'), async (req, res) => {
  try {
    const {
      hours24Price,
      hours48Price,
      hours72Price,
      isActive,
      maxFeaturedCasts,
      maxUserFeaturedCasts
    } = req.body;

    // Validation
    if (hours24Price <= 0 || hours48Price <= 0 || hours72Price <= 0) {
      return res.status(400).json({ error: 'Prices must be greater than zero' });
    }

    if (maxFeaturedCasts < 1 || maxUserFeaturedCasts < 1) {
      return res.status(400).json({ error: 'Maximum values must be at least 1' });
    }

    // Get first settings record or create if it doesn't exist
    const [existingSettings] = await db
      .select({ id: featuredCastPromotionSettings.id })
      .from(featuredCastPromotionSettings)
      .limit(1);

    if (existingSettings) {
      // Update existing settings
      await db
        .update(featuredCastPromotionSettings)
        .set({
          hours24Price,
          hours48Price,
          hours72Price,
          isActive,
          maxFeaturedCasts,
          maxUserFeaturedCasts,
          updatedAt: new Date(),
          updatedBy: req.user.id
        })
        .where(eq(featuredCastPromotionSettings.id, existingSettings.id));
    } else {
      // Create new settings
      await db
        .insert(featuredCastPromotionSettings)
        .values({
          hours24Price,
          hours48Price,
          hours72Price,
          isActive,
          maxFeaturedCasts,
          maxUserFeaturedCasts,
          updatedBy: req.user.id
        });
    }

    // Return updated settings
    const [settings] = await db
      .select()
      .from(featuredCastPromotionSettings)
      .limit(1);

    res.json(settings);
  } catch (error) {
    console.error('Error updating promotion settings:', error);
    res.status(500).json({ error: 'Failed to update promotion settings' });
  }
});

// User: Feature a cast with Bass Coins payment
router.post('/api/featured-casts/promote', isAuthenticated, async (req, res) => {
  try {
    const { castId, hours } = req.body;
    const userId = req.user.id;

    // Validate hours parameter (must be 24, 48, or 72)
    if (![24, 48, 72].includes(hours)) {
      return res.status(400).json({ error: 'Hours must be 24, 48, or 72' });
    }

    // Check if cast exists and belongs to the user
    const [castData] = await db
      .select()
      .from(casts)
      .where(eq(casts.id, castId));

    if (!castData) {
      return res.status(404).json({ error: 'Cast not found' });
    }

    // Verify the user owns the cast or is the creator of the cast
    if (castData.userId !== userId && (!castData.creatorId || !(await isUserCreator(userId, castData.creatorId)))) {
      return res.status(403).json({ error: 'You do not have permission to feature this cast' });
    }

    // Get promotion settings
    const [settings] = await db
      .select()
      .from(featuredCastPromotionSettings)
      .where(eq(featuredCastPromotionSettings.isActive, true))
      .limit(1);

    if (!settings) {
      return res.status(404).json({ error: 'Promotion feature is not currently available' });
    }

    // Check if max number of featured casts has been reached
    const currentFeaturedCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(featuredCasts)
      .where(and(
        eq(featuredCasts.isPaid, true),
        gt(featuredCasts.expiresAt, new Date())
      ));

    if (Number(currentFeaturedCount[0].count) >= settings.maxFeaturedCasts) {
      return res.status(400).json({ error: 'Maximum number of featured casts has been reached' });
    }

    // Check if user has reached their max featured casts
    const userFeaturedCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(featuredCasts)
      .where(and(
        eq(featuredCasts.isPaid, true),
        eq(featuredCasts.paidBy, userId),
        gt(featuredCasts.expiresAt, new Date())
      ));

    if (Number(userFeaturedCount[0].count) >= settings.maxUserFeaturedCasts) {
      return res.status(400).json({ error: `You have reached your limit of ${settings.maxUserFeaturedCasts} featured casts` });
    }

    // Check if cast is already featured
    const [existingFeature] = await db
      .select()
      .from(featuredCasts)
      .where(and(
        eq(featuredCasts.castId, castId),
        gt(featuredCasts.expiresAt, new Date())
      ));

    if (existingFeature) {
      return res.status(400).json({ error: 'This cast is already featured' });
    }

    // Determine price based on hours
    let price = 0;
    if (hours === 24) {
      price = Number(settings.hours24Price);
    } else if (hours === 48) {
      price = Number(settings.hours48Price);
    } else if (hours === 72) {
      price = Number(settings.hours72Price);
    }

    // Check if user has enough Bass Coins
    const [userBalance] = await db
      .select()
      .from(bassCoinsBalance)
      .where(eq(bassCoinsBalance.userId, userId));

    if (!userBalance || Number(userBalance.balance) < price) {
      return res.status(400).json({ error: 'Insufficient Bass Coins balance' });
    }

    // Calculate expiration time
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + hours);

    // Get the highest position number
    const [maxPosition] = await db
      .select({ max: sql<number>`MAX(${featuredCasts.position})` })
      .from(featuredCasts);

    const position = (maxPosition.max || 0) + 1;

    // Transaction to process payment and feature cast
    await db.transaction(async (tx) => {
      // Deduct Bass Coins from user balance
      await tx
        .update(bassCoinsBalance)
        .set({
          balance: sql`${bassCoinsBalance.balance} - ${price}`,
          updatedAt: new Date()
        })
        .where(eq(bassCoinsBalance.userId, userId));

      // Record transaction
      await tx
        .insert(bassCoinsTransactions)
        .values({
          userId,
          amount: -price,
          transactionType: 'feature_purchase',
          description: `Featured cast payment for ${hours} hours`,
          transactionDate: new Date(),
          featureId: null, // No feature ID for this transaction type
          metadata: JSON.stringify({
            castId,
            hours,
            expiresAt
          })
        });

      // Add cast to featured casts
      await tx
        .insert(featuredCasts)
        .values({
          castId,
          position,
          isPaid: true,
          paidBy: userId,
          paidAmount: price,
          featuredHours: hours,
          expiresAt,
          createdAt: new Date(),
          updatedAt: new Date()
        });
    });

    // Return success response with cast details
    const [featuredCast] = await db
      .select({
        id: featuredCasts.id,
        castId: featuredCasts.castId,
        position: featuredCasts.position,
        isPaid: featuredCasts.isPaid,
        paidAmount: featuredCasts.paidAmount,
        featuredHours: featuredCasts.featuredHours,
        expiresAt: featuredCasts.expiresAt,
        createdAt: featuredCasts.createdAt
      })
      .from(featuredCasts)
      .where(eq(featuredCasts.castId, castId))
      .orderBy(desc(featuredCasts.createdAt))
      .limit(1);

    res.json({
      success: true,
      message: `Cast successfully featured for ${hours} hours`,
      featuredCast
    });
  } catch (error) {
    console.error('Error featuring cast:', error);
    res.status(500).json({ error: 'Failed to feature cast' });
  }
});

// Helper function to check if a user is the owner of a creator profile
async function isUserCreator(userId, creatorId) {
  const [creator] = await db
    .select()
    .from(creators)
    .where(and(
      eq(creators.id, creatorId),
      eq(creators.userId, userId)
    ));
  
  return !!creator;
}

export default router;