import express from 'express';
import { db } from '@db';
import { creeks, counties, creekFavorites, creekComments, creekPins, users } from '@db/schema';
import { eq, and, like, or, desc, asc, sql, inArray, isNull } from 'drizzle-orm';
import { checkPermission } from '../middleware/check-permission';
import { calculateBaselines, refreshAndCalculateBaseline } from '../utils/creek-baseline-calculator';
import { logger } from '../utils/logger';

const router = express.Router();

// Get all creeks - general listing endpoint
router.get('/api/creeks', async (req, res) => {
  try {
    // SAFETY: Add no-cache headers for real-time water data
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    // Use the caching layer to get creeks list
    const { getCachedCreeks } = await import('../utils/creek-cache');
    
    // Get cached creeks (or fresh if not cached)
    try {
      const allCreeks = await getCachedCreeks();
      return res.json(allCreeks);
    } catch (err: any) {
      // Fallback to a safe, minimal query if any error occurs (schema mismatch or otherwise)
      console.warn('getCachedCreeks failed, falling back to minimal creeks query:', err && (err.message || err));
      const minimalCreeks = await db
        .select({ id: sql`id`, usgs_id: sql`usgs_id`, name: sql`name`, state_code: sql`state_code`, county_name: sql`county_name` })
        .from(creeks as any);
      return res.json(minimalCreeks.map((c: any) => ({ id: c.id, usgsId: c.usgs_id, name: c.name, stateCode: c.state_code, countyName: c.county_name })));
    }
  } catch (error) {
    console.error('Error fetching all creeks:', error);
    res.status(500).json({ error: 'Failed to fetch creeks' });
  }
});

// Get all counties with optional state filtering
router.get('/api/counties', async (req, res) => {
  try {
    console.log('=== COUNTIES ENDPOINT CALLED ===');
    console.log(`Raw request query: ${JSON.stringify(req.query)}`);
    
    // Use the caching layer to get counties list
    const { getCachedCounties } = await import('../utils/creek-cache');
    
    // Check if state filter is provided - handle as string or array
    let stateFilter;
    
    if (req.query.state) {
      console.log(`State filter provided: ${req.query.state}, type: ${typeof req.query.state}`);
      
      if (Array.isArray(req.query.state)) {
        stateFilter = req.query.state.map(s => String(s).toUpperCase());
      } else {
        stateFilter = [String(req.query.state).toUpperCase()];
      }
      
      console.log(`Processed state filter: ${JSON.stringify(stateFilter)}`);
    } else {
      console.log('No state filter provided');
    }
    
    // Get cached counties (or fresh if not cached) with optional state filter
    const allCounties = await getCachedCounties({}, stateFilter);
    
    // Return counties filtered by state
    res.json(allCounties);
  
  } catch (error) {
    console.error('Error fetching counties:', error);
    res.status(500).json({ error: 'Failed to fetch counties' });
  }
});

// Search creeks with pagination
router.get('/api/creeks/search', async (req, res) => {
  try {
    // SAFETY: Add no-cache headers for real-time water data
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const query = req.query.query as string;
    const stateCode = req.query.stateCode as string;
    const countyId = parseInt(req.query.countyId as string) || undefined;
    
    console.log(`Searching for creeks with query: "${query}", stateCode: ${stateCode || 'any'}, countyId: ${countyId || 'any'}`);
    
    // Use the caching layer to get the creek search results
    const { getCachedCreekSearch } = await import('../utils/creek-cache');
    
    // Request cached results (or fresh if not in cache)
    const results = await getCachedCreekSearch({
      query,
      stateCode,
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

// Get popular creeks - must be defined before :id route
router.get('/api/creeks/popular', async (req, res) => {
  try {
    // SAFETY: Add no-cache headers for real-time water data
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    // Get the limit of results to return (default to 5)
    const limit = parseInt(req.query.limit as string) || 5;
    
    // Get the most favorited creeks with raw SQL
    const query = sql`
      SELECT 
        c.id,
        c.usgs_id,
        c.name,
        COUNT(cf.id) as favorite_count
      FROM creeks c
      LEFT JOIN creek_favorites cf ON c.id = cf.creek_id
      GROUP BY c.id, c.usgs_id, c.name
      ORDER BY COUNT(cf.id) DESC
      LIMIT ${limit}
    `;
    
    const result = await db.execute(query);
    
    // Get full creek data including metadata for popular creeks
    const popularCreekIds = result.rows.map(row => row.id);
    
    if (popularCreekIds.length === 0) {
      return res.json([]);
    }
    
    // Fetch complete creek data with metadata
    const popularCreeks = await db
      .select()
      .from(creeks)
      .where(inArray(creeks.id, popularCreekIds));
    
    // Return the popular creeks with current data extracted from metadata
    res.json(result.rows.map(row => {
      const creek = popularCreeks.find(c => c.id === row.id);
      let currentDepth = null;
      let currentFlow = null;
      
      // Extract current depth and flow from metadata if available
      if (creek?.metadata && typeof creek.metadata === 'object') {
        const metadata = creek.metadata as any;
        const timeSeries = metadata?.value?.timeSeries || [];
        
        // Find depth data (USGS parameter code 00065)
        const depthSeries = timeSeries.find((series: any) => 
          series?.variable?.variableCode?.[0]?.value === '00065'
        );
        
        // Find flow data (USGS parameter code 00060)
        const flowSeries = timeSeries.find((series: any) => 
          series?.variable?.variableCode?.[0]?.value === '00060'
        );
        
        if (depthSeries?.values?.[0]?.value?.[0]) {
          currentDepth = parseFloat(depthSeries.values[0].value[0].value);
        }
        
        if (flowSeries?.values?.[0]?.value?.[0]) {
          currentFlow = parseFloat(flowSeries.values[0].value[0].value);
        }
      }
      
      return {
        id: row.id,
        usgsId: row.usgs_id,
        name: row.name,
        currentDepth,
        currentFlow,
        baselineDepth: creek?.baselineDepth || null,
        baselineFlow: creek?.baselineFlow || null,
        lastUpdated: creek?.lastUpdated || null,
        favoriteCount: parseInt(row.favorite_count) || 0
      };
    }));
  } catch (error) {
    console.error('Error fetching popular creeks:', error);
    res.status(500).json({
      error: 'Failed to fetch popular creeks',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get creek details
router.get('/api/creeks/:id', async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    const forceRefresh = req.query.refresh === 'true';
    
    // Use the caching layer to get creek details
    const { getCachedCreekDetails } = await import('../utils/creek-cache');
    
    // Get cached creek details (or fresh if not cached)
    // Pass forceRefresh option if specified in the query
    const creek = await getCachedCreekDetails(creekId, { forceRefresh });
    
    if (!creek) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    res.json(creek);
  } catch (error) {
    console.error('Error fetching creek details:', error);
    res.status(500).json({ error: 'Failed to fetch creek details' });
  }
});

// Force refresh creek metadata from USGS
router.post('/api/creeks/:id/refresh', async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    
    // Import metadata utilities dynamically to avoid circular dependencies
    const { refreshCreekMetadata, clearMetadataCache } = await import('../utils/creek-metadata-processor');
    
    // Clear in-memory cache to ensure fresh data on forced refresh
    clearMetadataCache();
    
    // Force a refresh of the creek metadata from USGS
    // This will automatically send notifications about significant changes
    const updatedCreek = await refreshCreekMetadata(creekId);
    
    if (!updatedCreek) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    // Import getCachedCreekDetails to get the complete creek info
    const { getCachedCreekDetails } = await import('../utils/creek-cache');
    
    // Get the full creek details from the database after refresh
    // Force a cache refresh to ensure we get the latest data
    const creek = await getCachedCreekDetails(creekId, { forceRefresh: true });
    
    // Get the count of users who have favorited this creek
    const [{ count }] = await db
      .select({
        count: sql<number>`count(*)`.mapWith(Number)
      })
      .from(creekFavorites)
      .where(eq(creekFavorites.creekId, creekId));
    
    // Return success response
    res.json({ 
      success: true, 
      message: 'Creek metadata refreshed successfully',
      creek,
      notificationsCount: count || 0
    });
  } catch (error) {
    console.error('Error refreshing creek metadata:', error);
    res.status(500).json({ error: 'Failed to refresh creek metadata' });
  }
});

// Creek favorites routes
router.get('/api/creek-favorites', checkPermission('view-creek-favorites'), async (req, res) => {
  try {
    // SAFETY: Add no-cache headers for real-time water data
    res.set({
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    
    const userId = req.query.userId ? parseInt(req.query.userId as string) : req.user?.id;
    // Always force refresh for creek favorites regardless of query parameter
    // This ensures favorites always show the latest real-time data
    const shouldRefreshData = true; // Changed to always be true - favorite creeks should always refresh
    const forceFresh = req.query.forceFresh === 'true';
    
    if (!userId) {
      return res.status(401).json({ error: 'User ID is required' });
    }
    
    // Update the query to include county information
    const favorites = await db
      .select({
        creek_favorites: creekFavorites,
        creeks: creeks,
        county: counties
      })
      .from(creekFavorites)
      .leftJoin(creeks, eq(creekFavorites.creekId, creeks.id))
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(eq(creekFavorites.userId, userId))
      .orderBy(desc(creekFavorites.createdAt));
      
    // Always fetch fresh USGS data for all favorite creeks - critical for real-time updates
    const { refreshCreekMetadata, clearMetadataCache } = await import('../utils/creek-metadata-processor');
    
    // Always clear metadata cache when fetching favorites to ensure fresh data
    clearMetadataCache();
    
    // Process each creek to refresh its metadata from USGS
    for (const favorite of favorites) {
      if (favorite.creeks?.id) {
        try {
          console.log(`Refreshing metadata for favorite creek ID ${favorite.creeks.id}`);
          await refreshCreekMetadata(favorite.creeks.id);
        } catch (error) {
          console.error(`Error refreshing favorite creek ${favorite.creeks.id}:`, error);
          // Continue with other creeks even if one fails
        }
      }
    }
    
    res.json(favorites.map(row => ({
      ...row.creek_favorites,
      creek: {
        ...row.creeks,
        county: row.county ? {
          id: row.county.id,
          countyName: row.county.countyName,
          stateName: row.county.stateName
        } : null
      }
    })));
  } catch (error) {
    console.error('Error fetching creek favorites:', error);
    res.status(500).json({ error: 'Failed to fetch creek favorites' });
  }
});

// Get popular creek favorites - available to all users including guests
router.get('/api/creek-favorites/popular', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 3;
    
    // Query to get the most favorited creeks
    const popularCreeks = await db
      .select({
        creekId: creekFavorites.creekId,
        favoriteCount: sql<number>`count(${creekFavorites.id})`.as('favorite_count'),
      })
      .from(creekFavorites)
      .groupBy(creekFavorites.creekId)
      .orderBy(desc(sql<number>`count(${creekFavorites.id})`))
      .limit(limit);
    
    if (popularCreeks.length === 0) {
      return res.json([]);
    }
    
    // Get the creek details for the popular creeks
    const creekIds = popularCreeks.map(creek => creek.creekId);
    
    const creekDetails = await db
      .select()
      .from(creeks)
      .leftJoin(counties, eq(creeks.countyId, counties.id))
      .where(inArray(creeks.id, creekIds));
    
    // Map the creek details to include favorite count
    const result = creekDetails.map(row => {
      const populatedCreek = {
        ...row.creeks,
        county: row.counties,
        favoriteCount: popularCreeks.find(p => p.creekId === row.creeks.id)?.favoriteCount || 0
      };
      return {
        creek: populatedCreek,
        favoriteCount: popularCreeks.find(p => p.creekId === row.creeks.id)?.favoriteCount || 0
      };
    });
    
    // Sort by favorite count (highest first)
    result.sort((a, b) => b.favoriteCount - a.favoriteCount);
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching popular creek favorites:', error);
    res.status(500).json({ error: 'Failed to fetch popular creek favorites' });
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

// Get users who favorited a specific creek
router.get('/api/creek-favorites/:creekId/users', async (req, res) => {
  try {
    const creekId = parseInt(req.params.creekId);
    const limit = parseInt(req.query.limit as string) || 3;
    
    if (isNaN(creekId)) {
      return res.status(400).json({ error: 'Valid Creek ID is required' });
    }
    
    // Get user information for those who favorited this creek
    const favoritedUsers = await db
      .select({
        userId: users.id,
        username: users.username,
        avatarUrl: users.avatarUrl,
        favoriteId: creekFavorites.id,
        createdAt: creekFavorites.createdAt
      })
      .from(creekFavorites)
      .leftJoin(users, eq(creekFavorites.userId, users.id))
      .where(eq(creekFavorites.creekId, creekId))
      .orderBy(desc(creekFavorites.createdAt))
      .limit(limit);
    
    // Get total count of favorites for this creek
    const [{ count }] = await db
      .select({ 
        count: sql<number>`count(*)`.mapWith(Number) 
      })
      .from(creekFavorites)
      .where(eq(creekFavorites.creekId, creekId));
    
    res.json({ 
      users: favoritedUsers, 
      totalCount: count || 0 
    });
    
  } catch (error) {
    console.error('Error fetching creek favorite users:', error);
    res.status(500).json({ error: 'Failed to fetch creek favorite users' });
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
      
      // Get the creek details for the notification
      const [creekDetails] = await db
        .select({
          id: creeks.id,
          name: creeks.name,
          county: counties.countyName,
          state: counties.stateCode
        })
        .from(creeks)
        .leftJoin(counties, eq(creeks.countyId, counties.id))
        .where(eq(creeks.id, creekId));
        
      // Import WebSocket notification utilities
      const { sendCreekFavoriteNotification } = await import('../utils/websocket-manager');
      
      // Send a notification to the user using the dedicated creek favorite notification
      if (creekDetails) {
        // Send the notification through the WebSocket notification system
        await sendCreekFavoriteNotification(userId, creekId);
      }
      
      return res.json({ 
        added: true, 
        removed: false, 
        favorite: newFavorite,
        creek: creekDetails
      });
    }
  } catch (error) {
    console.error('Error toggling creek favorite:', error);
    res.status(500).json({ error: 'Failed to toggle creek favorite' });
  }
});

// Removed trending creeks endpoint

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
    // Require admin access
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Start the long-term baseline calculation process (async)
    logger.info('Manual long-term baseline calculation requested by admin:', req.user?.username);
    
    // Run the calculation in the background
    calculateBaselines().then(results => {
      logger.info('Long-term baseline calculation completed successfully:', results);
    }).catch(error => {
      logger.error('Error in manual long-term baseline calculation:', error);
    });
    
    // Return immediately with a success message
    res.json({ 
      success: true, 
      message: 'Long-term baseline calculation started using one year of historical data. This process runs asynchronously and may take several minutes to complete.'
    });
  } catch (error) {
    logger.error('Error triggering long-term baseline calculations:', error);
    res.status(500).json({ error: 'Failed to trigger long-term baseline calculations' });
  }
});

// Route to force recalculation of all creek baselines and update the next scheduled run
router.post('/api/admin/creeks/recalculate-all-baselines', checkPermission('manage-creek-data'), async (req, res) => {
  try {
    // Require admin access
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    // Log the request
    logger.info('Full recalculation of ALL creek baselines requested by admin:', req.user?.username);
    
    try {
      // First, import the scheduler functions
      const { triggerJob, getNextRunTimes } = await import('../utils/scheduler');
      
      // Trigger the baseline calculation job manually
      triggerJob('baselineCalculation').then(results => {
        logger.info('Long-term baseline recalculation completed for all creeks:', results);
      }).catch(error => {
        logger.error('Error in long-term baseline recalculation for all creeks:', error);
      });
      
      // Get the next scheduled run time for the baseline job
      const nextRuns = getNextRunTimes();
      const nextBaselineRun = nextRuns.baselineCalculation 
        ? new Date(nextRuns.baselineCalculation).toLocaleString()
        : 'Not scheduled';
      
      // Return immediately with a success message
      res.json({ 
        success: true, 
        message: 'Full recalculation of ALL creek baselines initiated. This process will run in the background and may take a significant amount of time to complete.',
        nextScheduledRun: nextBaselineRun,
        scheduledInterval: '60 days'
      });
    } catch (error) {
      logger.error('Error importing or triggering scheduler:', error);
      res.status(500).json({ error: 'Failed to trigger baseline recalculation for all creeks' });
    }
  } catch (error) {
    logger.error('Error in full creek baseline recalculation route:', error);
    res.status(500).json({ error: 'Failed to initiate full creek baseline recalculation' });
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
    
    logger.info(`Manual long-term baseline refresh requested for creek ${creek.usgsId} by admin user:`, req.user?.username);
    
    // Run the refresh and calculation in the background
    refreshAndCalculateBaseline(creekId).catch(error => {
      logger.error(`Error in manual long-term baseline refresh for creek ${creek.usgsId}:`, error);
    });
    
    // Return immediately with a success message
    res.json({ 
      success: true, 
      message: 'Creek metadata refresh and long-term baseline recalculation started using one year of historical data. This process runs asynchronously.'
    });
  } catch (error) {
    logger.error('Error refreshing creek long-term baseline:', error);
    res.status(500).json({ error: 'Failed to refresh creek long-term baseline' });
  }
});

// Get creek depth data specifically
router.get('/api/creeks/:id/depth', async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    
    if (isNaN(creekId)) {
      return res.status(400).json({ error: 'Invalid creek ID' });
    }
    
    // Get the creek with current metadata and baseline data
    const [creek] = await db
      .select()
      .from(creeks)
      .where(eq(creeks.id, creekId));
    
    if (!creek) {
      return res.status(404).json({ error: 'Creek not found' });
    }
    
    // Extract current depth from metadata
    let currentDepth = null;
    let lastUpdated = creek.lastUpdated;
    
    if (creek.metadata && typeof creek.metadata === 'object') {
      const metadata = creek.metadata as any;
      const timeSeries = metadata?.value?.timeSeries || [];
      
      // Find depth data (USGS parameter code 00065)
      const depthSeries = timeSeries.find((series: any) => 
        series?.variable?.variableCode?.[0]?.value === '00065'
      );
      
      if (depthSeries?.values?.[0]?.value?.[0]) {
        currentDepth = parseFloat(depthSeries.values[0].value[0].value);
        lastUpdated = new Date(depthSeries.values[0].value[0].dateTime);
      }
    }
    
    // Calculate status
    const baselineDepth = creek.baselineDepth ? parseFloat(String(creek.baselineDepth)) : null;
    let status = 'unknown';
    let percentage = null;
    
    if (currentDepth && baselineDepth) {
      percentage = Math.round((currentDepth / baselineDepth) * 100);
      if (percentage > 120) status = 'high';
      else if (percentage < 80) status = 'low';
      else status = 'normal';
    }
    
    res.json({
      creekId,
      name: creek.name,
      usgsId: creek.usgsId,
      currentDepth,
      baselineDepth,
      percentage,
      status,
      lastUpdated,
      unit: 'ft'
    });
  } catch (error) {
    logger.error('Error fetching creek depth data:', error);
    res.status(500).json({ error: 'Failed to fetch creek depth data' });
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

// Get detailed baseline depths for a creek (including metadata)
router.get('/api/creeks/:id/baseline-depths', async (req, res) => {
  try {
    const creekId = parseInt(req.params.id);
    
    if (isNaN(creekId)) {
      return res.status(400).json({ error: 'Invalid creek ID' });
    }

    const [creek] = await db
      .select()
      .from(creeks)
      .where(eq(creeks.id, creekId))
      .limit(1);

    if (!creek) {
      return res.status(404).json({ error: 'Creek not found' });
    }

    // Extract baseline data from metadata if available
    let baselineData = {
      depth: { mean: null, min: null, median: null },
      flow: { mean: null, min: null, median: null }
    };

    if (creek.metadata) {
      const metadata = creek.metadata as any;
      baselineData = metadata?.baselineData || baselineData;
    }

    res.json({
      creekId,
      baselineDepth: creek.baselineDepth || baselineData.depth.mean || '0.0',
      baselineFlow: creek.baselineFlow || baselineData.flow.mean || '0.0',
      seasonalAverage: baselineData.depth.median || '0.0',
      historicalLow: baselineData.depth.min || '0.0',
      historicalHigh: baselineData.depth.mean || '0.0',
      lastCalculated: creek.baselineLastUpdated || creek.lastUpdated || new Date()
    });
  } catch (error) {
    logger.error('Error fetching creek baseline depths:', error);
    res.status(500).json({ error: 'Failed to fetch creek baseline depths' });
  }
});

// Creek pins routes (DEPRECATED)
// These routes have been deprecated in favor of the favorites system
// Commented out to prevent continued usage of the pins system

router.get('/api/creek-pins', (req, res) => {
  res.status(410).json({
    error: 'This API endpoint is deprecated',
    message: 'The pins system has been replaced by the favorites system. Please use /api/creek-favorites instead.'
  });
});

router.post('/api/creek-pins', (req, res) => {
  res.status(410).json({
    error: 'This API endpoint is deprecated',
    message: 'The pins system has been replaced by the favorites system. Please use /api/creek-favorites instead.'
  });
});

router.put('/api/creek-pins/reorder', (req, res) => {
  res.status(410).json({
    error: 'This API endpoint is deprecated',
    message: 'The pins system has been replaced by the favorites system.'
  });
});

router.delete('/api/creek-pins/:id', (req, res) => {
  res.status(410).json({
    error: 'This API endpoint is deprecated',
    message: 'The pins system has been replaced by the favorites system. Please use /api/creek-favorites instead.'
  });
});

// Update county information for creeks without county IDs
router.post('/api/admin/creeks/update-counties', async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    
    console.log("Starting creek county update process...");
    
    // Get all creeks without county_id
    const creeksWithoutCounty = await db
      .select()
      .from(creeks)
      .where(isNull(creeks.countyId));
    
    console.log(`Found ${creeksWithoutCounty.length} creeks without county information`);
    
    let updatedCount = 0;
    let failedCount = 0;
    
    // Process creeks in batches to avoid overwhelming the server
    const batchSize = 25;
    const results = {
      totalCreeks: creeksWithoutCounty.length,
      updated: [] as Array<{id: number, name: string, county: string}>,
      failed: [] as Array<{id: number, name: string, reason: string}>
    };
    
    for (let i = 0; i < creeksWithoutCounty.length; i += batchSize) {
      const batch = creeksWithoutCounty.slice(i, i + batchSize);
      
      for (const creek of batch) {
        try {
          // Debug the metadata format
          console.log(`Processing creek ${creek.id} (${creek.name}): Metadata type: ${typeof creek.metadata}`);
          
          // Extract county code from metadata if it exists
          if (!creek.metadata || typeof creek.metadata !== 'object') {
            failedCount++;
            results.failed.push({
              id: creek.id,
              name: creek.name,
              reason: `Invalid metadata: ${JSON.stringify(creek.metadata).substring(0, 100)}`
            });
            continue;
          }
          
          // Handle the different metadata formats
          let metadataValue;
          if ('nil' in creek.metadata && 'value' in creek.metadata) {
            // This is the format we found with nil/name/value structure
            metadataValue = creek.metadata.value;
          } else {
            // Try using the metadata directly
            metadataValue = creek.metadata;
          }
          
          // Check if we have timeSeries data
          if (!metadataValue?.queryInfo || !metadataValue?.timeSeries?.[0]?.sourceInfo?.siteProperty) {
            failedCount++;
            results.failed.push({
              id: creek.id,
              name: creek.name,
              reason: 'No site property data in metadata'
            });
            continue;
          }
          
          // Log the siteProperty to understand its structure
          const siteInfo = metadataValue.timeSeries[0].sourceInfo;
          console.log(`Creek ${creek.id} (${creek.name}) site property:`, 
            JSON.stringify(siteInfo.siteProperty).substring(0, 300));
          
          // Try two different formats of siteProperty - could be an array or object with name/value keys
          let countyCd, stateCd;
          
          console.log(`Creek ${creek.id} (${creek.name}) - siteProperty type: ${typeof siteInfo.siteProperty}`);
          
          if (Array.isArray(siteInfo.siteProperty)) {
            // Format 1: Array of objects with name/value
            countyCd = siteInfo.siteProperty.find(p => p.name === "countyCd")?.value;
            stateCd = siteInfo.siteProperty.find(p => p.name === "stateCd")?.value;
            console.log(`  Format 1: Array of objects - Found county: ${countyCd}, state: ${stateCd}`);
          } else if (typeof siteInfo.siteProperty === 'object') {
            // Format 2: Direct object with keys
            if (siteInfo.siteProperty.countyCd) {
              countyCd = siteInfo.siteProperty.countyCd;
              stateCd = siteInfo.siteProperty.stateCd;
              console.log(`  Format 2: Direct object - Found county: ${countyCd}, state: ${stateCd}`);
            } else {
              // Try to access properties differently
              let sitePropertyObj = siteInfo.siteProperty as any;
              for (const key in sitePropertyObj) {
                console.log(`  Object property: ${key}`);
              }
              
              // Some metadata might have it as an array of objects
              let foundCounty = false;
              for (const key in sitePropertyObj) {
                if (Array.isArray(sitePropertyObj[key])) {
                  for (const item of sitePropertyObj[key]) {
                    if (item.name === "countyCd") {
                      countyCd = item.value;
                      foundCounty = true;
                    }
                    if (item.name === "stateCd") {
                      stateCd = item.value;
                    }
                  }
                }
              }
              
              if (foundCounty) {
                console.log(`  Format 3: Nested array - Found county: ${countyCd}, state: ${stateCd}`);
              }
            }
          }
          
          if (!countyCd || !stateCd) {
            failedCount++;
            results.failed.push({
              id: creek.id,
              name: creek.name,
              reason: 'Missing county or state code'
            });
            continue;
          }
          
          // Remove leading zeros from county code to match our format
          const formattedCountyCd = countyCd.replace(/^0+/, '');
          const formattedStateCd = stateCd.replace(/^0+/, '');
          
          // Look up the county in our database
          // We need to convert numeric state codes to two-letter state codes
          let stateAbbreviation = '';
          
          // Map of state numeric codes to two-letter abbreviations for common states
          const stateCodeMap: Record<string, string> = {
            '01': 'AL', '02': 'AK', '04': 'AZ', '05': 'AR', '06': 'CA',
            '08': 'CO', '09': 'CT', '10': 'DE', '11': 'DC', '12': 'FL',
            '13': 'GA', '15': 'HI', '16': 'ID', '17': 'IL', '18': 'IN',
            '19': 'IA', '20': 'KS', '21': 'KY', '22': 'LA', '23': 'ME',
            '24': 'MD', '25': 'MA', '26': 'MI', '27': 'MN', '28': 'MS',
            '29': 'MO', '30': 'MT', '31': 'NE', '32': 'NV', '33': 'NH',
            '34': 'NJ', '35': 'NM', '36': 'NY', '37': 'NC', '38': 'ND',
            '39': 'OH', '40': 'OK', '41': 'OR', '42': 'PA', '44': 'RI',
            '45': 'SC', '46': 'SD', '47': 'TN', '48': 'TX', '49': 'UT',
            '50': 'VT', '51': 'VA', '53': 'WA', '54': 'WV', '55': 'WI',
            '56': 'WY', '72': 'PR'
          };
          
          // Look up state code in our map
          if (stateCodeMap[formattedStateCd]) {
            stateAbbreviation = stateCodeMap[formattedStateCd];
          } else {
            console.log(`No state abbreviation found for code: ${formattedStateCd}`);
          }
          
          console.log(`Looking for county code ${formattedCountyCd} in state ${stateAbbreviation || formattedStateCd}`);
          
          // Try to find the county match
          let countyMatch;
          
          if (stateAbbreviation) {
            // Search by state abbreviation
            [countyMatch] = await db
              .select()
              .from(counties)
              .where(
                and(
                  eq(counties.countyCode, formattedCountyCd),
                  eq(counties.stateCode, stateAbbreviation)
                )
              )
              .limit(1);
          }
          
          // If no match, try generic search as fallback
          if (!countyMatch) {
            [countyMatch] = await db
              .select()
              .from(counties)
              .where(eq(counties.countyCode, formattedCountyCd))
              .limit(1);
          }
          
          if (!countyMatch) {
            failedCount++;
            results.failed.push({
              id: creek.id,
              name: creek.name,
              reason: `No county match found for codes: ${stateCd}-${countyCd}`
            });
            continue;
          }
          
          // Update the creek with the county id
          await db
            .update(creeks)
            .set({ countyId: countyMatch.id })
            .where(eq(creeks.id, creek.id));
          
          updatedCount++;
          results.updated.push({
            id: creek.id,
            name: creek.name,
            county: `${countyMatch.countyName}, ${countyMatch.stateName}`
          });
        } catch (error) {
          failedCount++;
          results.failed.push({
            id: creek.id,
            name: creek.name,
            reason: error instanceof Error ? error.message : String(error)
          });
        }
      }
      
      // After each batch, return progress to keep the connection alive
      if (i + batchSize < creeksWithoutCounty.length) {
        console.log(`Processed ${Math.min(i + batchSize, creeksWithoutCounty.length)} of ${creeksWithoutCounty.length} creeks...`);
      }
    }
    
    const summary = {
      totalProcessed: creeksWithoutCounty.length,
      updatedCount,
      failedCount,
      results
    };
    
    console.log(`County update complete: ${updatedCount} updated, ${failedCount} failed`);
    res.json(summary);
  } catch (error) {
    console.error('Error in county update process:', error);
    res.status(500).json({ 
      error: 'Failed to update creek counties',
      details: error instanceof Error ? error.message : String(error)
    });
  }
});

// Get USGS historical time series data for specific time ranges
router.get('/api/creeks/:usgsId/historical', async (req, res) => {
  try {
    const { usgsId } = req.params;
    const { period = 'P1D', parameterCd = '00060,00065' } = req.query;
    
    // Validate period format (ISO 8601 duration format)
    const validPeriods = ['PT1H', 'P1D', 'P7D', 'P14D', 'P30D', 'P60D'];
    const validParameterCodes = ['00060', '00065', '00060,00065'];
    
    if (!validPeriods.includes(period as string)) {
      return res.status(400).json({ 
        error: 'Invalid period format. Supported values: PT1H, P1D, P7D, P14D, P30D, P60D' 
      });
    }
    
    // Use the period directly - no conversion needed
    const actualPeriod = period;
    
    if (!validParameterCodes.includes(parameterCd as string)) {
      return res.status(400).json({ 
        error: 'Invalid parameter code. Supported values: 00060, 00065, or 00060,00065' 
      });
    }
    
    // Construct USGS API URL
    const apiUrl = `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${usgsId}&parameterCd=${parameterCd}&period=${actualPeriod}`;
    
    logger.info(`Fetching historical USGS data for creek ${usgsId} with period ${actualPeriod} (requested: ${period})`);
    
    // Fetch data from USGS API
    const response = await fetch(apiUrl);
    const data = await response.json();
    
    // Return the USGS API response
    res.json(data);
  } catch (error) {
    logger.error('Error fetching USGS historical time series data:', error);
    res.status(500).json({ error: 'Failed to fetch USGS historical time series data' });
  }
});

export default router;