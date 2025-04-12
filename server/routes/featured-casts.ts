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
    // Get featured casts with related cast information
    const featured = await db.query.featuredCasts.findMany({
      orderBy: asc(featuredCasts.position),
      with: {
        cast: {
          with: {
            creator: true,
            category: true,
            owner: true
          }
        }
      }
    });

    res.json(featured);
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
          like(casts.content, `%${search}%`),
          // Join with creators and search by creator name
          sql`EXISTS (
            SELECT 1 FROM ${creators}
            WHERE ${creators.id} = ${casts.creatorId}
            AND (
              ${like(creators.name, `%${search}%`)} OR
              ${like(creators.bio, `%${search}%`)}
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

    // Get casts with related information
    const allCasts = await db.query.casts.findMany({
      where: whereClause,
      limit: perPage,
      offset,
      orderBy: [desc(casts.createdAt)],
      with: {
        creator: true,
        category: true,
        owner: true
      }
    });

    // Get IDs of featured casts for marking
    const featuredCastIds = await db
      .select({ castId: featuredCasts.castId })
      .from(featuredCasts);

    const featuredIds = featuredCastIds.map(f => f.castId);

    // Add a flag to indicate which casts are already featured
    const castsWithFeaturedFlag = allCasts.map(cast => ({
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
    const featured = await db.query.featuredCasts.findMany({
      orderBy: asc(featuredCasts.position),
      with: {
        cast: {
          with: {
            creator: true,
            category: true,
            owner: true
          }
        }
      }
    });

    res.json(featured);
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

    // Return the updated list
    const updated = await db.query.featuredCasts.findMany({
      orderBy: asc(featuredCasts.position),
      with: {
        cast: {
          with: {
            creator: true,
            category: true,
            owner: true
          }
        }
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Error updating featured casts:', error);
    res.status(500).json({ error: 'Failed to update featured casts' });
  }
});

export default router;