import express from 'express';
import { db } from '@db/index';
import { 
  casts, 
  featuredCasts, 
  creators, 
  categories,
  users
} from '@db/schema';
import { eq, sql, desc, asc, like, and, or, inArray, isNull } from 'drizzle-orm';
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

export default router;