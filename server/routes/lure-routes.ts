import express from 'express';
import { db } from '../db';
import { verifyToken, requireAuth } from '../jwt-auth';
import { checkPermission } from '../middleware/check-permission';
import { 
  lures, 
  lureCategories, 
  lureBrands,
  lureReviews, 
  lureImages,
  lureTips,
  userFavoriteLures,
  lureFavorites,
  insertLureSchema,
  insertLureCategorySchema,
  insertLureBrandSchema,
  insertLureReviewSchema,
  insertLureImageSchema,
  insertLureTipSchema,
  insertUserFavoriteLureSchema,
  insertLureFavoriteSchema
} from '@shared/schema';
import { desc, eq, and, like, or, isNull, inArray } from 'drizzle-orm';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'lures');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, 'lure-' + uniqueSuffix + ext);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (ext && mimetype) {
      return cb(null, true);
    }
    
    cb(new Error('Only JPG, PNG, and WebP image files are allowed'));
  }
});

// Get all lure categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await db.select()
      .from(lureCategories)
      .where(eq(lureCategories.isActive, true))
      .orderBy(lureCategories.order);
    
    res.status(200).json(categories);
  } catch (error) {
    console.error('Error fetching lure categories:', error);
    res.status(500).json({ error: 'Failed to fetch lure categories' });
  }
});

// Get all lure brands
router.get('/brands', async (req, res) => {
  try {
    const brands = await db.select()
      .from(lureBrands)
      .where(eq(lureBrands.isActive, true))
      .orderBy(lureBrands.name);
    
    res.status(200).json(brands);
  } catch (error) {
    console.error('Error fetching lure brands:', error);
    res.status(500).json({ error: 'Failed to fetch lure brands' });
  }
});

// Get all lures with optional filtering
router.get('/', async (req, res) => {
  try {
    const { 
      categoryId, 
      brandId, 
      search,
      featured,
      page = 1, 
      limit = 20 
    } = req.query;
    
    const offset = (Number(page) - 1) * Number(limit);
    
    let query = db.select({
      id: lures.id,
      name: lures.name,
      description: lures.description,
      categoryId: lures.categoryId,
      brandId: lures.brandId,
      price: lures.price,
      size: lures.size,
      weight: lures.weight,
      colorDescription: lures.colorDescription,
      pattern: lures.pattern,
      material: lures.material,
      featuredImageId: lures.featuredImageId,
      averageRating: lures.averageRating,
      reviewCount: lures.reviewCount,
      viewCount: lures.viewCount,
      categoryName: lureCategories.name,
      brandName: lureBrands.name
    })
    .from(lures)
    .leftJoin(lureCategories, eq(lures.categoryId, lureCategories.id))
    .leftJoin(lureBrands, eq(lures.brandId, lureBrands.id))
    .where(eq(lures.isActive, true));
    
    // Apply filters if provided
    if (categoryId) {
      query = query.where(eq(lures.categoryId, Number(categoryId)));
    }
    
    if (brandId) {
      query = query.where(eq(lures.brandId, Number(brandId)));
    }
    
    if (search) {
      const searchTerm = `%${search}%`;
      query = query.where(
        or(
          like(lures.name, searchTerm),
          like(lures.description, searchTerm)
        )
      );
    }
    
    if (featured === 'true') {
      query = query.where(eq(lures.featured, true));
    }
    
    // Get total count for pagination
    const totalCountResult = await db.select({ count: db.fn.count() })
      .from(lures)
      .where(eq(lures.isActive, true));
      
    const totalCount = Number(totalCountResult[0].count);
    
    // Execute the main query with pagination
    query = query.limit(Number(limit)).offset(offset);
    query = query.orderBy(desc(lures.createdAt));
    
    const lureResults = await query;
    
    // Get featured images for lures
    const lureIds = lureResults.map(lure => lure.id);
    
    const images = await db.select()
      .from(lureImages)
      .where(
        or(
          inArray(lureImages.id, lureResults.filter(l => l.featuredImageId).map(l => l.featuredImageId)),
          and(
            inArray(lureImages.lureId, lureIds),
            eq(lureImages.isPrimary, true)
          )
        )
      );
    
    // Combine lures with their featured images
    const luresWithImages = lureResults.map(lure => {
      let featuredImage = null;
      
      if (lure.featuredImageId) {
        featuredImage = images.find(img => img.id === lure.featuredImageId);
      } else {
        featuredImage = images.find(img => img.lureId === lure.id && img.isPrimary);
      }
      
      return {
        ...lure,
        featuredImage: featuredImage ? featuredImage.imageUrl : null
      };
    });
    
    res.status(200).json({
      lures: luresWithImages,
      pagination: {
        totalItems: totalCount,
        totalPages: Math.ceil(totalCount / Number(limit)),
        currentPage: Number(page),
        itemsPerPage: Number(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching lures:', error);
    res.status(500).json({ error: 'Failed to fetch lures' });
  }
});

// Get a specific lure by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Increment view count
    await db.update(lures)
      .set({ 
        viewCount: db.raw('view_count + 1'),
        updatedAt: new Date()
      })
      .where(eq(lures.id, Number(id)));
    
    // Get lure details
    const [lureResult] = await db.select({
      id: lures.id,
      name: lures.name,
      description: lures.description,
      categoryId: lures.categoryId,
      brandId: lures.brandId,
      size: lures.size,
      weight: lures.weight,
      length: lures.length,
      colorDescription: lures.colorDescription,
      hookSize: lures.hookSize,
      pattern: lures.pattern,
      material: lures.material,
      price: lures.price,
      buyUrl: lures.buyUrl,
      articleUrl: lures.articleUrl,
      featuredImageId: lures.featuredImageId,
      averageRating: lures.averageRating,
      reviewCount: lures.reviewCount,
      viewCount: lures.viewCount,
      categoryName: lureCategories.name,
      brandName: lureBrands.name,
      createdAt: lures.createdAt
    })
    .from(lures)
    .leftJoin(lureCategories, eq(lures.categoryId, lureCategories.id))
    .leftJoin(lureBrands, eq(lures.brandId, lureBrands.id))
    .where(eq(lures.id, Number(id)));
    
    if (!lureResult) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    // Get all images for this lure
    const images = await db.select()
      .from(lureImages)
      .where(eq(lureImages.lureId, Number(id)))
      .orderBy(lureImages.order);
    
    // Get tips for this lure
    const tips = await db.select({
      id: lureTips.id,
      tip: lureTips.tip,
      userId: lureTips.userId,
      createdAt: lureTips.createdAt,
      username: db.sql`(SELECT username FROM users WHERE id = ${lureTips.userId})`
    })
    .from(lureTips)
    .where(
      and(
        eq(lureTips.lureId, Number(id)),
        eq(lureTips.isApproved, true)
      )
    )
    .orderBy(desc(lureTips.createdAt));
    
    // Get reviews for this lure
    const reviews = await db.select({
      id: lureReviews.id,
      rating: lureReviews.rating,
      title: lureReviews.title,
      review: lureReviews.review,
      userId: lureReviews.userId,
      createdAt: lureReviews.createdAt,
      isVerified: lureReviews.isVerified,
      username: db.sql`(SELECT username FROM users WHERE id = ${lureReviews.userId})`,
      avatarUrl: db.sql`(SELECT avatar_url FROM users WHERE id = ${lureReviews.userId})`
    })
    .from(lureReviews)
    .where(
      and(
        eq(lureReviews.lureId, Number(id)),
        eq(lureReviews.isApproved, true)
      )
    )
    .orderBy(desc(lureReviews.createdAt));
    
    // Check if user has favorited this lure
    let isFavorite = false;
    if (req.user && req.user.id) {
      const [favorite] = await db.select()
        .from(userFavoriteLures)
        .where(
          and(
            eq(userFavoriteLures.lureId, Number(id)),
            eq(userFavoriteLures.userId, req.user.id)
          )
        );
      
      isFavorite = !!favorite;
    }
    
    // Combine all data
    const lureDetails = {
      ...lureResult,
      images,
      tips,
      reviews,
      isFavorite
    };
    
    res.status(200).json(lureDetails);
  } catch (error) {
    console.error('Error fetching lure details:', error);
    res.status(500).json({ error: 'Failed to fetch lure details' });
  }
});

// Add a new lure (admin only)
router.post('/', requireAuth, async (req, res) => {
  if (!await checkPermission(req, res, 'manage-lures')) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  try {
    const validatedData = insertLureSchema.parse(req.body);
    
    // Add created by user ID
    const data = {
      ...validatedData,
      createdBy: req.user?.id,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const [newLure] = await db.insert(lures).values(data).returning();
    
    res.status(201).json(newLure);
  } catch (error) {
    console.error('Error creating lure:', error);
    res.status(400).json({ error: error.message || 'Failed to create lure' });
  }
});

// Update a lure (admin only)
router.put('/:id', requireAuth, async (req, res) => {
  if (!await checkPermission(req, res, 'manage-lures')) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  try {
    const { id } = req.params;
    const data = {
      ...req.body,
      updatedAt: new Date()
    };
    
    const [updatedLure] = await db.update(lures)
      .set(data)
      .where(eq(lures.id, Number(id)))
      .returning();
    
    if (!updatedLure) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    res.status(200).json(updatedLure);
  } catch (error) {
    console.error('Error updating lure:', error);
    res.status(400).json({ error: error.message || 'Failed to update lure' });
  }
});

// Delete a lure (admin only)
router.delete('/:id', requireAuth, async (req, res) => {
  if (!await checkPermission(req, res, 'manage-lures')) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  try {
    const { id } = req.params;
    
    // Instead of physically deleting, mark as inactive
    const [deletedLure] = await db.update(lures)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(lures.id, Number(id)))
      .returning();
    
    if (!deletedLure) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    res.status(200).json({ message: 'Lure successfully deleted' });
  } catch (error) {
    console.error('Error deleting lure:', error);
    res.status(500).json({ error: 'Failed to delete lure' });
  }
});

// Upload lure images
router.post('/:id/images', requireAuth, upload.array('images', 5), async (req, res) => {
  if (!await checkPermission(req, res, 'manage-lures')) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  try {
    const { id } = req.params;
    const files = req.files as Express.Multer.File[];
    
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No images uploaded' });
    }
    
    // Check if lure exists
    const [lure] = await db.select().from(lures).where(eq(lures.id, Number(id)));
    if (!lure) {
      return res.status(404).json({ error: 'Lure not found' });
    }
    
    // Process and save each image
    const imagePromises = files.map(async (file, index) => {
      // Convert file path to relative URL path
      const relativePath = file.path.replace(process.cwd(), '');
      const imageUrl = relativePath.replace(/\\/g, '/'); // Handle Windows paths
      
      // Set the first image as primary if no other primary images exist
      let isPrimary = false;
      if (index === 0) {
        const primaryImages = await db.select()
          .from(lureImages)
          .where(
            and(
              eq(lureImages.lureId, Number(id)),
              eq(lureImages.isPrimary, true)
            )
          );
        
        isPrimary = primaryImages.length === 0;
      }
      
      // Get the highest order number for existing images
      const [{ maxOrder }] = await db.select({
        maxOrder: db.fn.max(lureImages.order)
      })
      .from(lureImages)
      .where(eq(lureImages.lureId, Number(id)));
      
      const order = (maxOrder || 0) + index + 1;
      
      // Insert image record into database
      const [newImage] = await db.insert(lureImages)
        .values({
          lureId: Number(id),
          imageUrl,
          isPrimary,
          order,
          uploadedBy: req.user?.id,
          createdAt: new Date()
        })
        .returning();
      
      // If this is the first image and no featured image is set, update the lure
      if (isPrimary && !lure.featuredImageId) {
        await db.update(lures)
          .set({ featuredImageId: newImage.id })
          .where(eq(lures.id, Number(id)));
      }
      
      return newImage;
    });
    
    const savedImages = await Promise.all(imagePromises);
    
    res.status(201).json(savedImages);
  } catch (error) {
    console.error('Error uploading lure images:', error);
    res.status(500).json({ error: 'Failed to upload images' });
  }
});

// Add a review for a lure
router.post('/:id/reviews', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const validatedData = insertLureReviewSchema.parse({
      ...req.body,
      lureId: Number(id),
      userId,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    // Check if user has already reviewed this lure
    const [existingReview] = await db.select()
      .from(lureReviews)
      .where(
        and(
          eq(lureReviews.lureId, Number(id)),
          eq(lureReviews.userId, userId)
        )
      );
    
    if (existingReview) {
      return res.status(400).json({ error: 'You have already reviewed this lure' });
    }
    
    // Determine if review needs approval
    const isAdmin = req.user?.isAdmin || false;
    const isApproved = isAdmin;
    
    const [newReview] = await db.insert(lureReviews)
      .values({
        ...validatedData,
        isApproved,
        approvedBy: isAdmin ? userId : null,
        approvedAt: isAdmin ? new Date() : null
      })
      .returning();
    
    // Update lure review stats
    await updateLureReviewStats(Number(id));
    
    res.status(201).json(newReview);
  } catch (error) {
    console.error('Error adding lure review:', error);
    res.status(400).json({ error: error.message || 'Failed to add review' });
  }
});

// Add a tip for a lure
router.post('/:id/tips', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const { tip } = req.body;
    
    if (!tip || typeof tip !== 'string' || tip.trim().length < 5) {
      return res.status(400).json({ error: 'Valid tip content is required (min 5 characters)' });
    }
    
    // Determine if tip needs approval
    const isAdmin = req.user?.isAdmin || false;
    const isApproved = isAdmin;
    
    const [newTip] = await db.insert(lureTips)
      .values({
        lureId: Number(id),
        userId,
        tip: tip.trim(),
        isApproved,
        approvedBy: isAdmin ? userId : null,
        approvedAt: isAdmin ? new Date() : null,
        createdAt: new Date()
      })
      .returning();
    
    res.status(201).json(newTip);
  } catch (error) {
    console.error('Error adding lure tip:', error);
    res.status(500).json({ error: 'Failed to add tip' });
  }
});

// Toggle favorite status for a lure
router.post('/:id/favorite', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Check if already favorited
    const [existingFavorite] = await db.select()
      .from(userFavoriteLures)
      .where(
        and(
          eq(userFavoriteLures.lureId, Number(id)),
          eq(userFavoriteLures.userId, userId)
        )
      );
    
    if (existingFavorite) {
      // Remove from favorites
      await db.delete(userFavoriteLures)
        .where(eq(userFavoriteLures.id, existingFavorite.id));
      
      return res.status(200).json({ isFavorite: false });
    } else {
      // Add to favorites
      await db.insert(userFavoriteLures)
        .values({
          lureId: Number(id),
          userId,
          createdAt: new Date()
        });
      
      return res.status(200).json({ isFavorite: true });
    }
  } catch (error) {
    console.error('Error toggling lure favorite status:', error);
    res.status(500).json({ error: 'Failed to update favorite status' });
  }
});

// Get user's favorite lures
router.get('/user/favorites', requireAuth, async (req, res) => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    const favorites = await db.select({
      id: lures.id,
      name: lures.name,
      categoryId: lures.categoryId,
      brandId: lures.brandId,
      price: lures.price,
      averageRating: lures.averageRating,
      reviewCount: lures.reviewCount,
      favoriteId: userFavoriteLures.id,
      favoriteDate: userFavoriteLures.createdAt,
      categoryName: lureCategories.name,
      brandName: lureBrands.name
    })
    .from(userFavoriteLures)
    .innerJoin(lures, eq(userFavoriteLures.lureId, lures.id))
    .leftJoin(lureCategories, eq(lures.categoryId, lureCategories.id))
    .leftJoin(lureBrands, eq(lures.brandId, lureBrands.id))
    .where(
      and(
        eq(userFavoriteLures.userId, userId),
        eq(lures.isActive, true)
      )
    )
    .orderBy(desc(userFavoriteLures.createdAt));
    
    // Get featured images for lures
    const lureIds = favorites.map(fav => fav.id);
    
    const images = await db.select()
      .from(lureImages)
      .where(
        or(
          inArray(lureImages.id, favorites.filter(l => l.featuredImageId).map(l => l.featuredImageId)),
          and(
            inArray(lureImages.lureId, lureIds),
            eq(lureImages.isPrimary, true)
          )
        )
      );
    
    // Combine favorites with their images
    const favoritesWithImages = favorites.map(favorite => {
      let featuredImage = images.find(img => 
        img.lureId === favorite.id && img.isPrimary
      );
      
      return {
        ...favorite,
        featuredImage: featuredImage ? featuredImage.imageUrl : null
      };
    });
    
    res.status(200).json(favoritesWithImages);
  } catch (error) {
    console.error('Error fetching favorite lures:', error);
    res.status(500).json({ error: 'Failed to fetch favorite lures' });
  }
});

// Approve a review (admin only)
router.post('/reviews/:reviewId/approve', requireAuth, async (req, res) => {
  if (!await checkPermission(req, res, 'manage-lures')) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  try {
    const { reviewId } = req.params;
    const adminId = req.user?.id;
    
    const [review] = await db.select().from(lureReviews).where(eq(lureReviews.id, Number(reviewId)));
    
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    
    const [updatedReview] = await db.update(lureReviews)
      .set({
        isApproved: true,
        approvedBy: adminId,
        approvedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(lureReviews.id, Number(reviewId)))
      .returning();
    
    // Update lure review stats
    await updateLureReviewStats(review.lureId);
    
    res.status(200).json(updatedReview);
  } catch (error) {
    console.error('Error approving review:', error);
    res.status(500).json({ error: 'Failed to approve review' });
  }
});

// Approve a tip (admin only)
router.post('/tips/:tipId/approve', requireAuth, async (req, res) => {
  if (!await checkPermission(req, res, 'manage-lures')) {
    return res.status(403).json({ error: 'Permission denied' });
  }

  try {
    const { tipId } = req.params;
    const adminId = req.user?.id;
    
    const [tip] = await db.select().from(lureTips).where(eq(lureTips.id, Number(tipId)));
    
    if (!tip) {
      return res.status(404).json({ error: 'Tip not found' });
    }
    
    const [updatedTip] = await db.update(lureTips)
      .set({
        isApproved: true,
        approvedBy: adminId,
        approvedAt: new Date()
      })
      .where(eq(lureTips.id, Number(tipId)))
      .returning();
    
    res.status(200).json(updatedTip);
  } catch (error) {
    console.error('Error approving tip:', error);
    res.status(500).json({ error: 'Failed to approve tip' });
  }
});

// Utility function to update lure rating and review count
async function updateLureReviewStats(lureId: number) {
  try {
    // Get approved reviews
    const reviews = await db.select()
      .from(lureReviews)
      .where(
        and(
          eq(lureReviews.lureId, lureId),
          eq(lureReviews.isApproved, true)
        )
      );
    
    if (reviews.length === 0) {
      // Reset stats if no approved reviews
      await db.update(lures)
        .set({
          averageRating: 0,
          reviewCount: 0,
          updatedAt: new Date()
        })
        .where(eq(lures.id, lureId));
      return;
    }
    
    // Calculate average rating
    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = (totalRating / reviews.length).toFixed(1);
    
    // Update lure record
    await db.update(lures)
      .set({
        averageRating,
        reviewCount: reviews.length,
        updatedAt: new Date()
      })
      .where(eq(lures.id, lureId));
  } catch (error) {
    console.error('Error updating lure review stats:', error);
  }
}

export default router;