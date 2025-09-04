import { Router } from 'express';
import { db } from '../db-fixed';
import { 
  featureCategories, 
  platformFeatures,
  insertFeatureCategorySchema,
  insertPlatformFeatureSchema,
  type FeatureCategory,
  type PlatformFeature 
} from '@shared/schema';
import { eq, asc, desc } from 'drizzle-orm';
import { verifyToken } from '../jwt-auth';

const router = Router();

// Middleware to check admin access
const requireAdmin = (req: any, res: any, next: any) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Apply authentication and admin check to all routes
router.use(verifyToken);
router.use(requireAdmin);

// FEATURE CATEGORIES CRUD

// GET all feature categories with their features
router.get('/categories', async (req, res) => {
  try {
    const categories = await db
      .select()
      .from(featureCategories)
      .orderBy(asc(featureCategories.position), asc(featureCategories.name));
    
    // Get features for each category
    const categoriesWithFeatures = await Promise.all(
      categories.map(async (category) => {
        const features = await db
          .select()
          .from(platformFeatures)
          .where(eq(platformFeatures.categoryId, category.id))
          .orderBy(asc(platformFeatures.position), asc(platformFeatures.name));
        
        return {
          ...category,
          features,
          featureCount: features.length
        };
      })
    );

    res.json(categoriesWithFeatures);
  } catch (error) {
    console.error('Error fetching feature categories:', error);
    res.status(500).json({ error: 'Failed to fetch feature categories' });
  }
});

// GET single feature category
router.get('/categories/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [category] = await db
      .select()
      .from(featureCategories)
      .where(eq(featureCategories.id, parseInt(id)));

    if (!category) {
      return res.status(404).json({ error: 'Feature category not found' });
    }

    const features = await db
      .select()
      .from(platformFeatures)
      .where(eq(platformFeatures.categoryId, category.id))
      .orderBy(asc(platformFeatures.position), asc(platformFeatures.name));

    res.json({ ...category, features });
  } catch (error) {
    console.error('Error fetching feature category:', error);
    res.status(500).json({ error: 'Failed to fetch feature category' });
  }
});

// CREATE new feature category
router.post('/categories', async (req, res) => {
  try {
    const validatedData = insertFeatureCategorySchema.parse(req.body);
    
    const [newCategory] = await db
      .insert(featureCategories)
      .values(validatedData)
      .returning();

    res.status(201).json(newCategory);
  } catch (error) {
    console.error('Error creating feature category:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create feature category' });
  }
});

// UPDATE feature category
router.put('/categories/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = insertFeatureCategorySchema.partial().parse(req.body);
    
    const [updatedCategory] = await db
      .update(featureCategories)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(eq(featureCategories.id, parseInt(id)))
      .returning();

    if (!updatedCategory) {
      return res.status(404).json({ error: 'Feature category not found' });
    }

    res.json(updatedCategory);
  } catch (error) {
    console.error('Error updating feature category:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update feature category' });
  }
});

// DELETE feature category
router.delete('/categories/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if category has features
    const featuresCount = await db
      .select({ count: platformFeatures.id })
      .from(platformFeatures)
      .where(eq(platformFeatures.categoryId, parseInt(id)));

    if (featuresCount.length > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete category with existing features',
        featureCount: featuresCount.length 
      });
    }

    const [deletedCategory] = await db
      .delete(featureCategories)
      .where(eq(featureCategories.id, parseInt(id)))
      .returning();

    if (!deletedCategory) {
      return res.status(404).json({ error: 'Feature category not found' });
    }

    res.json({ message: 'Feature category deleted successfully', category: deletedCategory });
  } catch (error) {
    console.error('Error deleting feature category:', error);
    res.status(500).json({ error: 'Failed to delete feature category' });
  }
});

// PLATFORM FEATURES CRUD

// GET all features (optionally filtered by category)
router.get('/features', async (req, res) => {
  try {
    const { categoryId, status, priority } = req.query;
    
    let query = db.select({
      id: platformFeatures.id,
      name: platformFeatures.name,
      description: platformFeatures.description,
      status: platformFeatures.status,
      priority: platformFeatures.priority,
      version: platformFeatures.version,
      implementationNotes: platformFeatures.implementationNotes,
      adminNotes: platformFeatures.adminNotes,
      userFacing: platformFeatures.userFacing,
      requiresAuth: platformFeatures.requiresAuth,
      position: platformFeatures.position,
      createdAt: platformFeatures.createdAt,
      updatedAt: platformFeatures.updatedAt,
      categoryId: platformFeatures.categoryId,
      categoryName: featureCategories.name,
      categoryIcon: featureCategories.icon,
    }).from(platformFeatures)
      .leftJoin(featureCategories, eq(platformFeatures.categoryId, featureCategories.id));

    // Apply filters
    if (categoryId) {
      query = query.where(eq(platformFeatures.categoryId, parseInt(categoryId as string)));
    }
    if (status) {
      query = query.where(eq(platformFeatures.status, status as string));
    }
    if (priority) {
      query = query.where(eq(platformFeatures.priority, priority as string));
    }

    const features = await query.orderBy(
      asc(featureCategories.position),
      asc(platformFeatures.position),
      asc(platformFeatures.name)
    );

    res.json(features);
  } catch (error) {
    console.error('Error fetching features:', error);
    res.status(500).json({ error: 'Failed to fetch features' });
  }
});

// GET single feature
router.get('/features/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [feature] = await db
      .select({
        id: platformFeatures.id,
        name: platformFeatures.name,
        description: platformFeatures.description,
        status: platformFeatures.status,
        priority: platformFeatures.priority,
        version: platformFeatures.version,
        implementationNotes: platformFeatures.implementationNotes,
        adminNotes: platformFeatures.adminNotes,
        userFacing: platformFeatures.userFacing,
        requiresAuth: platformFeatures.requiresAuth,
        position: platformFeatures.position,
        createdAt: platformFeatures.createdAt,
        updatedAt: platformFeatures.updatedAt,
        categoryId: platformFeatures.categoryId,
        categoryName: featureCategories.name,
        categoryIcon: featureCategories.icon,
      })
      .from(platformFeatures)
      .leftJoin(featureCategories, eq(platformFeatures.categoryId, featureCategories.id))
      .where(eq(platformFeatures.id, parseInt(id)));

    if (!feature) {
      return res.status(404).json({ error: 'Feature not found' });
    }

    res.json(feature);
  } catch (error) {
    console.error('Error fetching feature:', error);
    res.status(500).json({ error: 'Failed to fetch feature' });
  }
});

// CREATE new feature
router.post('/features', async (req, res) => {
  try {
    const validatedData = insertPlatformFeatureSchema.parse(req.body);
    
    // Verify category exists
    const [category] = await db
      .select()
      .from(featureCategories)
      .where(eq(featureCategories.id, validatedData.categoryId));

    if (!category) {
      return res.status(400).json({ error: 'Invalid category ID' });
    }

    const [newFeature] = await db
      .insert(platformFeatures)
      .values(validatedData)
      .returning();

    res.status(201).json(newFeature);
  } catch (error) {
    console.error('Error creating feature:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create feature' });
  }
});

// UPDATE feature
router.put('/features/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const validatedData = insertPlatformFeatureSchema.partial().parse(req.body);
    
    // If categoryId is being updated, verify it exists
    if (validatedData.categoryId) {
      const [category] = await db
        .select()
        .from(featureCategories)
        .where(eq(featureCategories.id, validatedData.categoryId));

      if (!category) {
        return res.status(400).json({ error: 'Invalid category ID' });
      }
    }

    const [updatedFeature] = await db
      .update(platformFeatures)
      .set({ ...validatedData, updatedAt: new Date() })
      .where(eq(platformFeatures.id, parseInt(id)))
      .returning();

    if (!updatedFeature) {
      return res.status(404).json({ error: 'Feature not found' });
    }

    res.json(updatedFeature);
  } catch (error) {
    console.error('Error updating feature:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update feature' });
  }
});

// DELETE feature
router.delete('/features/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [deletedFeature] = await db
      .delete(platformFeatures)
      .where(eq(platformFeatures.id, parseInt(id)))
      .returning();

    if (!deletedFeature) {
      return res.status(404).json({ error: 'Feature not found' });
    }

    res.json({ message: 'Feature deleted successfully', feature: deletedFeature });
  } catch (error) {
    console.error('Error deleting feature:', error);
    res.status(500).json({ error: 'Failed to delete feature' });
  }
});

// BULK OPERATIONS

// Bulk update feature positions within a category
router.put('/categories/:categoryId/reorder', async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { featureIds } = req.body; // Array of feature IDs in new order

    if (!Array.isArray(featureIds)) {
      return res.status(400).json({ error: 'featureIds must be an array' });
    }

    // Update positions
    await Promise.all(
      featureIds.map((id: number, index: number) =>
        db
          .update(platformFeatures)
          .set({ position: index, updatedAt: new Date() })
          .where(eq(platformFeatures.id, id))
      )
    );

    res.json({ message: 'Features reordered successfully' });
  } catch (error) {
    console.error('Error reordering features:', error);
    res.status(500).json({ error: 'Failed to reorder features' });
  }
});

// Bulk update category positions
router.put('/categories/reorder', async (req, res) => {
  try {
    const { categoryIds } = req.body; // Array of category IDs in new order

    if (!Array.isArray(categoryIds)) {
      return res.status(400).json({ error: 'categoryIds must be an array' });
    }

    // Update positions
    await Promise.all(
      categoryIds.map((id: number, index: number) =>
        db
          .update(featureCategories)
          .set({ position: index, updatedAt: new Date() })
          .where(eq(featureCategories.id, id))
      )
    );

    res.json({ message: 'Categories reordered successfully' });
  } catch (error) {
    console.error('Error reordering categories:', error);
    res.status(500).json({ error: 'Failed to reorder categories' });
  }
});

// Get feature statistics
router.get('/stats', async (req, res) => {
  try {
    const totalFeatures = await db
      .select({ count: platformFeatures.id })
      .from(platformFeatures);

    const activeFeatures = await db
      .select({ count: platformFeatures.id })
      .from(platformFeatures)
      .where(eq(platformFeatures.status, 'active'));

    const featuresByStatus = await db
      .select({
        status: platformFeatures.status,
        count: platformFeatures.id
      })
      .from(platformFeatures)
      .groupBy(platformFeatures.status);

    const featuresByPriority = await db
      .select({
        priority: platformFeatures.priority,
        count: platformFeatures.id
      })
      .from(platformFeatures)
      .groupBy(platformFeatures.priority);

    const categoriesCount = await db
      .select({ count: featureCategories.id })
      .from(featureCategories);

    res.json({
      totalFeatures: totalFeatures.length,
      activeFeatures: activeFeatures.length,
      totalCategories: categoriesCount.length,
      featuresByStatus,
      featuresByPriority
    });
  } catch (error) {
    console.error('Error fetching feature stats:', error);
    res.status(500).json({ error: 'Failed to fetch feature statistics' });
  }
});

export default router;