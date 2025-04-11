import express from 'express';
import { db } from '@db';
import { creeks, counties, creekFavorites, creekComments, users } from '@db/schema';
import { eq, and, like, or, desc, asc, sql } from 'drizzle-orm';
import { checkPermission } from '../middleware/check-permission';

const router = express.Router();

// Get all counties
router.get('/api/counties', async (req, res) => {
  try {
    const allCounties = await db.select().from(counties).orderBy(counties.stateName, counties.countyName);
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
    const offset = (page - 1) * limit;
    const query = req.query.query as string;
    const countyId = parseInt(req.query.countyId as string) || undefined;
    
    console.log(`Searching for creeks with query: "${query}", countyId: ${countyId || 'any'}`);
    
    let conditions = [];
    
    // Add search conditions - only if query is not empty
    if (query && query.trim()) {
      const searchTerm = query.trim();
      // Fix search by using ILIKE for case-insensitive search
      conditions.push(
        or(
          sql`${creeks.name} ILIKE ${`%${searchTerm}%`}`,
          sql`${creeks.usgsId} ILIKE ${`%${searchTerm}%`}`,
          sql`COALESCE(${creeks.description}, '') ILIKE ${`%${searchTerm}%`}`
        )
      );
      
      console.log(`Search term: "${searchTerm}"`);
    }
    
    // Add county filter
    if (countyId) {
      conditions.push(eq(creeks.countyId, countyId));
      console.log(`Filtering by county ID: ${countyId}`);
    }
    
    // Apply conditions
    const whereCondition = conditions.length > 0 
      ? and(...conditions) 
      : undefined;
    
    console.log(`Executing search query with conditions: ${conditions.length > 0 ? 'YES' : 'NO'}`);
    
    // Get results count first - needed for pagination
    const countResult = await db
      .select({ count: sql`count(${creeks.id})` })
      .from(creeks)
      .where(whereCondition || undefined);
    
    const count = Number(countResult[0]?.count || 0);
    console.log(`Found ${count} matching creek(s)`);
    
    // Get paginated results 
    const paginatedCreeks = await db
      .select({
        creek: creeks,
        county: counties
      })
      .from(creeks)
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(whereCondition || undefined)
      .limit(limit)
      .offset(offset)
      .orderBy(desc(creeks.lastUpdated));
    
    console.log(`Returning ${paginatedCreeks.length} creek(s) for page ${page}`);
    
    res.json({
      creeks: paginatedCreeks.map(row => ({
        ...row.creek,
        county: row.county
      })),
      total: count,
      currentPage: page,
      totalPages: Math.ceil(count / limit),
    });
  } catch (error) {
    console.error('Error searching creeks:', error);
    res.status(500).json({ error: 'Failed to search creeks' });
  }
});

// Get creek details
router.get('/api/creeks/:id', async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    
    const [creek] = await db
      .select()
      .from(creeks)
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(eq(creeks.id, creekId));
    
    if (!creek) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    res.json({
      ...creek.creeks,
      county: creek.counties
    });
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

export default router;