import express from 'express';
import { db } from '@db';
import { creeks, counties, creekFavorites, creekComments, creekPins, users } from '@db/schema';
import { eq, and, like, or, desc, asc, sql, inArray } from 'drizzle-orm';
import { checkPermission } from '../middleware/check-permission';
import { calculateBaselines, refreshAndCalculateBaseline } from '../utils/creek-baseline-calculator';
import { logger } from '../utils/logger';

const router = express.Router();

// Get all counties
router.get('/api/counties', async (req, res) => {
  try {
    // Use the caching layer to get counties list
    const { getCachedCounties } = await import('../utils/creek-cache');
    
    // Get cached counties (or fresh if not cached)
    const allCounties = await getCachedCounties();
    
    res.json(allCounties);
  } catch (error) {
    console.error('Error fetching counties:', error);
    res.status(500).json({ error: 'Failed to fetch counties' });
  }
});

// Search creeks with pagination
router.get('/api/creeks/search', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const query = req.query.query as string;
    const countyId = parseInt(req.query.countyId as string) || undefined;
    
    console.log(`Searching for creeks with query: "${query}", countyId: ${countyId || 'any'}`);
    
    // Use the caching layer to get the creek search results
    const { getCachedCreekSearch } = await import('../utils/creek-cache');
    
    // Request cached results (or fresh if not in cache)
    const results = await getCachedCreekSearch({
      query,
      countyId,
      page,
      limit
    });
    
    // Return the cached or freshly fetched results
    res.json(results);
  } catch (error) {
    console.error('Error searching creeks:', error);
    res.status(500).json({ error: 'Failed to search creeks' });
  }
});

// Get creek details
router.get('/api/creeks/:id', async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    
    // Use the caching layer to get creek details
    const { getCachedCreekDetails } = await import('../utils/creek-cache');
    
    // Get cached creek details (or fresh if not cached)
    const creek = await getCachedCreekDetails(creekId);
    
    if (!creek) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    res.json(creek);
  } catch (error) {
    console.error('Error fetching creek details:', error);
    res.status(500).json({ error: 'Failed to fetch creek details' });
  }
});

// Creek favorites routes
router.get('/api/creek-favorites', checkPermission('view-creek-favorites'), async (req, res) => {
  try {
    const userId = req.query.userId ? parseInt(req.query.userId as string) : req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User ID is required' });
    }
    
    const favorites = await db
      .select()
      .from(creekFavorites)
      .leftJoin(creeks, eq(creekFavorites.creekId, creeks.id))
      .where(eq(creekFavorites.userId, userId))
      .orderBy(desc(creekFavorites.createdAt));
    
    res.json(favorites.map(row => ({
      ...row.creek_favorites,
      creek: row.creeks
    })));
  } catch (error) {
    console.error('Error fetching creek favorites:', error);
    res.status(500).json({ error: 'Failed to fetch creek favorites' });
  }
});

// Get favorite status for a specific creek
router.get('/api/creek-favorites/:creekId', checkPermission('view-creek-favorites'), async (req, res) => {
  try {
    const creekId = parseInt(req.params.creekId);
    const userId = req.query.userId ? parseInt(req.query.userId as string) : req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User ID is required' });
    }
    
    const [favorite] = await db
      .select()
      .from(creekFavorites)
      .where(and(
        eq(creekFavorites.userId, userId),
        eq(creekFavorites.creekId, creekId)
      ));
    
    if (!favorite) {
      return res.status(404).json({ isFavorite: false });
    }
    
    res.json({ isFavorite: true, favorite });
  } catch (error) {
    console.error('Error fetching creek favorite status:', error);
    res.status(500).json({ error: 'Failed to fetch creek favorite status' });
  }
});

// Get batch favorite statuses for multiple creeks
router.post('/api/creek-favorites/batch', checkPermission('view-creek-favorites'), async (req, res) => {
  try {
    const { creekIds, userId: requestedUserId } = req.body;
    const userId = requestedUserId || req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User ID is required' });
    }
    
    if (!Array.isArray(creekIds) || creekIds.length === 0) {
      return res.status(400).json({ error: 'Creek IDs array is required' });
    }
    
    // Convert creekIds to a string array for the SQL IN clause
    const creekIdsStringArray = creekIds.map(id => id.toString());
    
    // Get all favorites for this user and the requested creek IDs
    const favorites = await db
      .select()
      .from(creekFavorites)
      .where(and(
        eq(creekFavorites.userId, userId),
        sql`${creekFavorites.creekId} IN (${sql.join(creekIds, sql`, `)})`
      ));
    
    // Create a map of creek ID to favorite status
    const result = creekIds.reduce((acc, creekId) => {
      const found = favorites.find(fav => fav.creekId === creekId);
      acc[creekId] = {
        creekId,
        isFavorite: !!found,
        favoriteId: found ? found.id : null
      };
      return acc;
    }, {} as Record<number, { creekId: number, isFavorite: boolean, favoriteId: number | null }>);
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching batch creek favorite statuses:', error);
    res.status(500).json({ error: 'Failed to fetch batch creek favorite statuses' });
  }
});

// Toggle favorite status
router.post('/api/creek-favorites/toggle', checkPermission('manage-creek-favorites'), async (req, res) => {
  try {
    const { creekId, userId } = req.body;
    
    if (!creekId || !userId) {
      return res.status(400).json({ error: 'Creek ID and User ID are required' });
    }
    
    // Check if the favorite already exists
    const [existingFavorite] = await db
      .select()
      .from(creekFavorites)
      .where(and(
        eq(creekFavorites.userId, userId),
        eq(creekFavorites.creekId, creekId)
      ));
    
    if (existingFavorite) {
      // Remove the favorite
      await db
        .delete(creekFavorites)
        .where(eq(creekFavorites.id, existingFavorite.id));
      
      return res.json({ added: false, removed: true });
    } else {
      // Add a new favorite
      const [newFavorite] = await db
        .insert(creekFavorites)
        .values({
          userId,
          creekId
        })
        .returning();
      
      return res.json({ added: true, removed: false, favorite: newFavorite });
    }
  } catch (error) {
    console.error('Error toggling creek favorite:', error);
    res.status(500).json({ error: 'Failed to toggle creek favorite' });
  }
});

// Creek comments routes
router.get('/api/creek-comments', checkPermission('view-creek-comments'), async (req, res) => {
  try {
    const creekId = req.query.creekId ? parseInt(req.query.creekId as string) : undefined;
    
    if (!creekId) {
      return res.status(400).json({ error: 'Creek ID is required' });
    }
    
    const comments = await db
      .select()
      .from(creekComments)
      .leftJoin(users, eq(creekComments.userId, users.id))
      .where(eq(creekComments.creekId, creekId))
      .orderBy(desc(creekComments.createdAt));
    
    res.json(comments.map(row => ({
      ...row.creek_comments,
      user: row.users ? {
        id: row.users.id,
        username: row.users.username,
        avatarUrl: row.users.avatarUrl
      } : null
    })));
  } catch (error) {
    console.error('Error fetching creek comments:', error);
    res.status(500).json({ error: 'Failed to fetch creek comments' });
  }
});

// Add a comment
router.post('/api/creek-comments', checkPermission('manage-creek-comments'), async (req, res) => {
  try {
    const { creekId, userId, content } = req.body;
    
    if (!creekId || !userId || !content?.trim()) {
      return res.status(400).json({ error: 'Creek ID, User ID, and comment content are required' });
    }
    
    const [comment] = await db
      .insert(creekComments)
      .values({
        creekId,
        userId,
        content: content.trim()
      })
      .returning();
    
    // Get user info for the response
    const [user] = await db
      .select({ id: users.id, username: users.username, avatarUrl: users.avatarUrl })
      .from(users)
      .where(eq(users.id, userId));
    
    res.status(201).json({
      ...comment,
      user
    });
  } catch (error) {
    console.error('Error adding creek comment:', error);
    res.status(500).json({ error: 'Failed to add creek comment' });
  }
});

// Update a comment
router.put('/api/creek-comments/:id', checkPermission('manage-creek-comments'), async (req, res) => {
  try {
    const commentId = parseInt(req.params.id);
    const { content } = req.body;
    
    if (!content?.trim()) {
      return res.status(400).json({ error: 'Comment content is required' });
    }
    
    // Check if the user owns the comment or is an admin
    const [comment] = await db
      .select()
      .from(creekComments)
      .where(eq(creekComments.id, commentId));
    
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    
    if (comment.userId !== req.user?.id && !req.user?.isAdmin) {
      return res.status(403).json({ error: 'You can only edit your own comments' });
    }
    
    const [updatedComment] = await db
      .update(creekComments)
      .set({
        content: content.trim(),
        updatedAt: new Date()
      })
      .where(eq(creekComments.id, commentId))
      .returning();
    
    // Get user info for the response
    const [user] = await db
      .select({ id: users.id, username: users.username, avatarUrl: users.avatarUrl })
      .from(users)
      .where(eq(users.id, updatedComment.userId));
    
    res.json({
      ...updatedComment,
      user
    });
  } catch (error) {
    console.error('Error updating creek comment:', error);
    res.status(500).json({ error: 'Failed to update creek comment' });
  }
});

// Delete a comment
router.delete('/api/creek-comments/:id', checkPermission('manage-creek-comments'), async (req, res) => {
  try {
    const commentId = parseInt(req.params.id);
    
    // Check if the user owns the comment or is an admin
    const [comment] = await db
      .select()
      .from(creekComments)
      .where(eq(creekComments.id, commentId));
    
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    
    if (comment.userId !== req.user?.id && !req.user?.isAdmin) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }
    
    await db
      .delete(creekComments)
      .where(eq(creekComments.id, commentId));
    
    res.json({ success: true, message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Error deleting creek comment:', error);
    res.status(500).json({ error: 'Failed to delete creek comment' });
  }
});

// Baseline calculations routes (admin only)

// Manually trigger baseline calculations for all creeks
router.post('/api/creeks/calculate-baselines', checkPermission('manage-creek-data'), async (req, res) => {
  try {
    // Check if the user is an admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Start the baseline calculation process (async)
    logger.info('Manual baseline calculation requested by admin user:', req.user?.username);
    
    // Run the calculation in the background
    calculateBaselines().catch(error => {
      logger.error('Error in manual baseline calculation:', error);
    });
    
    // Return immediately with a success message
    res.json({ 
      success: true, 
      message: 'Baseline calculation started. This process runs asynchronously and may take several minutes to complete.'
    });
  } catch (error) {
    logger.error('Error triggering baseline calculations:', error);
    res.status(500).json({ error: 'Failed to trigger baseline calculations' });
  }
});

// Refresh metadata and recalculate baseline for a specific creek
router.post('/api/creeks/:id/refresh-baseline', checkPermission('manage-creek-data'), async (req, res) => {
  try {
    // Check if the user is an admin
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    const creekId = parseInt(req.params.id);
    
    // Check if the creek exists
    const [creek] = await db
      .select()
      .from(creeks)
      .where(eq(creeks.id, creekId));
    
    if (!creek) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    logger.info(`Manual baseline refresh requested for creek ${creek.usgsId} by admin user:`, req.user?.username);
    
    // Run the refresh and calculation in the background
    refreshAndCalculateBaseline(creekId).catch(error => {
      logger.error(`Error in manual baseline refresh for creek ${creek.usgsId}:`, error);
    });
    
    // Return immediately with a success message
    res.json({ 
      success: true, 
      message: 'Creek metadata refresh and baseline recalculation started. This process runs asynchronously.'
    });
  } catch (error) {
    logger.error('Error refreshing creek baseline:', error);
    res.status(500).json({ error: 'Failed to refresh creek baseline' });
  }
});

// Get baseline information for a creek
router.get('/api/creeks/:id/baseline', async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    
    // Get the creek with baseline data
    const [creek] = await db
      .select({
        id: creeks.id,
        name: creeks.name,
        usgsId: creeks.usgsId,
        baselineDepth: creeks.baselineDepth,
        baselineFlow: creeks.baselineFlow,
        baselineLastUpdated: creeks.baselineLastUpdated
      })
      .from(creeks)
      .where(eq(creeks.id, creekId));
    
    if (!creek) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    res.json(creek);
  } catch (error) {
    logger.error('Error fetching creek baseline data:', error);
    res.status(500).json({ error: 'Failed to fetch creek baseline data' });
  }
});

// Creek pins routes
// Get pinned creeks for a user
router.get('/api/creek-pins', checkPermission('view-creek-pins'), async (req, res) => {
  try {
    const userId = req.query.userId ? parseInt(req.query.userId as string) : req.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: 'User ID is required' });
    }
    
    const pins = await db
      .select()
      .from(creekPins)
      .leftJoin(creeks, eq(creekPins.creekId, creeks.id))
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(eq(creekPins.userId, userId))
      .orderBy(asc(creekPins.order));
    
    res.json(pins.map(row => ({
      id: row.creek_pins.id,
      creekId: row.creek_pins.creekId,
      userId: row.creek_pins.userId,
      order: row.creek_pins.order,
      createdAt: row.creek_pins.createdAt,
      creek: {
        ...row.creeks,
        county: row.counties ? {
          id: row.counties.id,
          countyName: row.counties.countyName,
          stateName: row.counties.stateName
        } : null
      }
    })));
  } catch (error) {
    console.error('Error fetching creek pins:', error);
    res.status(500).json({ error: 'Failed to fetch creek pins' });
  }
});

// Add a pin
router.post('/api/creek-pins', checkPermission('manage-creek-pins'), async (req, res) => {
  try {
    const { creekId, userId } = req.body;
    
    if (!creekId || !userId) {
      return res.status(400).json({ error: 'Creek ID and User ID are required' });
    }
    
    // Check if the pin already exists
    const [existingPin] = await db
      .select()
      .from(creekPins)
      .where(and(
        eq(creekPins.userId, userId),
        eq(creekPins.creekId, creekId)
      ));
    
    if (existingPin) {
      return res.status(400).json({ error: 'Creek is already pinned' });
    }
    
    // Get the highest order number for this user
    const maxOrderResult = await db
      .select({ maxOrder: sql`MAX(${creekPins.order})` })
      .from(creekPins)
      .where(eq(creekPins.userId, userId));
    
    // Get the max order or default to -1 so the first pin gets order 0
    const maxOrder = maxOrderResult[0]?.maxOrder !== null ? Number(maxOrderResult[0].maxOrder) : -1;
    
    // Create a new pin with the next order number
    const [newPin] = await db
      .insert(creekPins)
      .values({
        userId,
        creekId,
        order: maxOrder + 1
      })
      .returning();
    
    // Get the full pin with creek info
    const [pin] = await db
      .select()
      .from(creekPins)
      .leftJoin(creeks, eq(creekPins.creekId, creeks.id))
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(eq(creekPins.id, newPin.id));
    
    res.status(201).json({
      id: pin.creek_pins.id,
      creekId: pin.creek_pins.creekId,
      userId: pin.creek_pins.userId,
      order: pin.creek_pins.order,
      createdAt: pin.creek_pins.createdAt,
      creek: {
        ...pin.creeks,
        county: pin.counties ? {
          id: pin.counties.id,
          countyName: pin.counties.countyName,
          stateName: pin.counties.stateName
        } : null
      }
    });
  } catch (error) {
    console.error('Error adding creek pin:', error);
    res.status(500).json({ error: 'Failed to add creek pin' });
  }
});

// Update pin order
router.put('/api/creek-pins/reorder', checkPermission('manage-creek-pins'), async (req, res) => {
  try {
    const { userId, pins } = req.body;
    
    if (!userId || !Array.isArray(pins)) {
      return res.status(400).json({ error: 'User ID and pins array are required' });
    }
    
    // Verify the user owns these pins
    const userPins = await db
      .select()
      .from(creekPins)
      .where(eq(creekPins.userId, userId));
    
    const userPinIds = userPins.map(p => p.id);
    const requestedPinIds = pins.map(p => p.id);
    
    // Check if any of the requested pin IDs don't belong to this user
    const invalidPins = requestedPinIds.filter(id => !userPinIds.includes(id));
    if (invalidPins.length > 0) {
      return res.status(403).json({ 
        error: 'Some pins do not belong to this user',
        invalidPins
      });
    }
    
    // Update each pin with its new order
    const updates = [];
    for (const pin of pins) {
      updates.push(
        db.update(creekPins)
          .set({ order: pin.order })
          .where(eq(creekPins.id, pin.id))
      );
    }
    
    await Promise.all(updates);
    
    // Get the updated pins
    const updatedPins = await db
      .select()
      .from(creekPins)
      .leftJoin(creeks, eq(creekPins.creekId, creeks.id))
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(eq(creekPins.userId, userId))
      .orderBy(asc(creekPins.order));
    
    res.json(updatedPins.map(row => ({
      id: row.creek_pins.id,
      creekId: row.creek_pins.creekId,
      userId: row.creek_pins.userId,
      order: row.creek_pins.order,
      createdAt: row.creek_pins.createdAt,
      creek: {
        ...row.creeks,
        county: row.counties ? {
          id: row.counties.id,
          countyName: row.counties.countyName,
          stateName: row.counties.stateName
        } : null
      }
    })));
  } catch (error) {
    console.error('Error updating creek pin order:', error);
    res.status(500).json({ error: 'Failed to update creek pin order' });
  }
});

// Delete a pin
router.delete('/api/creek-pins/:id', checkPermission('manage-creek-pins'), async (req, res) => {
  try {
    const pinId = parseInt(req.params.id);
    
    // Check if the user owns the pin
    const [pin] = await db
      .select()
      .from(creekPins)
      .where(eq(creekPins.id, pinId));
    
    if (!pin) {
      return res.status(404).json({ error: 'Pin not found' });
    }
    
    if (pin.userId !== req.user?.id && !req.user?.isAdmin) {
      return res.status(403).json({ error: 'You can only delete your own pins' });
    }
    
    await db
      .delete(creekPins)
      .where(eq(creekPins.id, pinId));
    
    res.json({ success: true, message: 'Pin deleted successfully' });
  } catch (error) {
    console.error('Error deleting creek pin:', error);
    res.status(500).json({ error: 'Failed to delete creek pin' });
  }
});

export default router;