import { Router } from 'express';
import { db } from '@db';
import { sql } from 'drizzle-orm';
import { creators } from '@db/schema';

const router = Router();

// Get random creators
router.get('/api/creators/random', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 5;
    
    // Get random creators with their basic info
    let randomCreators: any[] = [];
    try {
      randomCreators = await db.query.creators.findMany({
        with: {
          owner: {
            columns: {
              id: true,
              username: true,
              avatarUrl: true,
            }
          },
          // Get a count of casts
          casts: {
            columns: {
              id: true,
            }
          },
          // Get a count of followers
          followerRelations: {
            columns: {
              id: true,
            }
          }
        },
        limit,
        orderBy: () => [sql`RANDOM()`], // Random ordering
      });
    } catch (err) {
      // Fallback for older DB/driver: select minimal creator fields
      console.warn('db.query.creators.findMany not available, falling back to select:', err && (err.message || err));
      randomCreators = await db
        .select()
        .from(creators as any)
        .limit(limit);
    }

    // Transform the result to include calculated fields
    const transformedCreators = randomCreators.map(creator => ({
      id: creator.id,
      creator_channel_name: creator.creator_channel_name,
      creator_channel_description: creator.creator_channel_description,
      creator_type: creator.creator_type,
      avatarUrl: creator.avatarUrl,
      level: creator.level,
      followerCount: creator.followerRelations?.length || 0,
      castCount: creator.casts?.length || 0,
      owner: creator.owner ? {
        id: creator.owner.id,
        username: creator.owner.username,
        avatarUrl: creator.owner.avatarUrl,
      } : null,
    }));

    res.json(transformedCreators);
  } catch (error) {
    console.error('Error fetching random creators:', error);
    res.status(500).json({ error: 'Failed to fetch random creators' });
  }
});

// Get featured or top creators
router.get('/api/creators/top', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 5;
    
    // Get top creators based on follower count
    let topCreators: any[] = [];
    try {
      topCreators = await db.query.creators.findMany({
        with: {
          owner: {
            columns: {
              id: true,
              username: true,
              avatarUrl: true,
            }
          },
          followerRelations: true,
        },
        limit,
      });
    } catch (err) {
      console.warn('db.query.creators.findMany not available for top creators, falling back to select:', err && (err.message || err));
      topCreators = await db
        .select()
        .from(creators as any)
        .limit(limit);
    }

    // Sort by follower count
    const sortedCreators = [...topCreators].sort((a, b) => 
      (b.followerRelations?.length || 0) - (a.followerRelations?.length || 0)
    );

    // Transform the results
    const transformedCreators = sortedCreators.map(creator => ({
      id: creator.id,
      creator_channel_name: creator.creator_channel_name,
      creator_channel_description: creator.creator_channel_description,
      creator_type: creator.creator_type,
      avatarUrl: creator.avatarUrl,
      level: creator.level,
      followerCount: creator.followerRelations?.length || 0,
    }));

    res.json(transformedCreators);
  } catch (error) {
    console.error('Error fetching top creators:', error);
    res.status(500).json({ error: 'Failed to fetch top creators' });
  }
});

// Get all creators (main endpoint)
router.get('/api/creators', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    
    // Get all creators with their basic info
    let allCreators: any[] = [];
    try {
      allCreators = await db.query.creators.findMany({
        with: {
          owner: {
            columns: {
              id: true,
              username: true,
              avatarUrl: true,
            }
          },
          // Get a count of followers
          followerRelations: {
            columns: {
              id: true,
            }
          }
        },
        limit,
        offset,
        orderBy: (creators, { desc }) => [desc(creators.id)],
      });
    } catch (err) {
      console.warn('db.query.creators.findMany not available for all creators, falling back to select:', err && (err.message || err));
      allCreators = await db
        .select()
        .from(creators as any)
        .limit(limit)
        .offset(offset)
        .orderBy(sql`id DESC` as any);
    }

    // Transform the result to include calculated fields and a debug-friendly shape
    const transformedCreators = allCreators.map(creator => ({
      id: creator.id,
      creator_channel_name: creator.creator_channel_name,
      creator_channel_description: creator.creator_channel_description,
      creator_type: creator.creator_type,
      avatarUrl: creator.avatarUrl,
      level: creator.level,
      // Keep both followerCount and followers so the UI can use either
      followerCount: creator.followerRelations?.length || 0,
      followers: creator.followerRelations?.length || 0,
      owner: creator.owner ? {
        id: creator.owner.id,
        username: creator.owner.username,
        avatarUrl: creator.owner.avatarUrl,
      } : null,
    }));

    console.log('[CREATORS_API] Returning creators count:', transformedCreators.length);

    res.json(transformedCreators);
  } catch (error) {
    console.error('Error fetching creators:', error);
    res.status(500).json({ error: 'Failed to fetch creators' });
  }
});

export default router;