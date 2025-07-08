import { Router } from 'express';
import { db } from '@db';
import { 
  roadmapItems, 
  roadmapComments, 
  roadmapVotes,
  insertRoadmapItemSchema,
  users
} from '@db/schema';
import { requireAuth } from '../jwt-auth';
import { eq, and, desc, asc, isNull, sql, count } from 'drizzle-orm';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { checkPermission } from '../middleware/check-permission';

const router = Router();

// Get all roadmap items
router.get('/', async (req, res) => {
  try {
    // Allow filtering by category and status
    const { category, status, sort, showPending } = req.query;
    
    // Building the query with all conditions from the start
    const baseConditions = [];
    if (category) {
      baseConditions.push(eq(roadmapItems.category, category as string));
    }
    
    if (status) {
      baseConditions.push(eq(roadmapItems.status, status as string));
    }
    
    // By default, only show approved items (unless specifically requesting pending items)
    if (showPending !== 'true') {
      baseConditions.push(eq(roadmapItems.approvalStatus, 'approved'));
    }
    
    // Combine conditions
    const whereCondition = baseConditions.length > 0 
      ? and(...baseConditions) 
      : undefined;
    
    // Build the query with proper sorting
    let query;
    if (sort === 'votes') {
      query = db.select({
        roadmapItem: roadmapItems,
        voteCount: count(roadmapVotes.id),
        creator: users
      })
      .from(roadmapItems)
      .leftJoin(roadmapVotes, eq(roadmapItems.id, roadmapVotes.roadmapItemId))
      .leftJoin(users, eq(roadmapItems.createdById, users.id))
      .where(whereCondition)
      .groupBy(roadmapItems.id, users.id)
      .orderBy(desc(sql`count(${roadmapVotes.id})`));
    } else if (sort === 'newest') {
      query = db.select({
        roadmapItem: roadmapItems,
        voteCount: count(roadmapVotes.id),
        creator: users
      })
      .from(roadmapItems)
      .leftJoin(roadmapVotes, eq(roadmapItems.id, roadmapVotes.roadmapItemId))
      .leftJoin(users, eq(roadmapItems.createdById, users.id))
      .where(whereCondition)
      .groupBy(roadmapItems.id, users.id)
      .orderBy(desc(roadmapItems.createdAt));
    } else if (sort === 'priority') {
      query = db.select({
        roadmapItem: roadmapItems,
        voteCount: count(roadmapVotes.id),
        creator: users
      })
      .from(roadmapItems)
      .leftJoin(roadmapVotes, eq(roadmapItems.id, roadmapVotes.roadmapItemId))
      .leftJoin(users, eq(roadmapItems.createdById, users.id))
      .where(whereCondition)
      .groupBy(roadmapItems.id, users.id)
      .orderBy(asc(roadmapItems.priority));
    } else {
      // Default sorting: first by status (planned -> in-progress -> completed), then by votes
      query = db.select({
        roadmapItem: roadmapItems,
        voteCount: count(roadmapVotes.id),
        creator: users
      })
      .from(roadmapItems)
      .leftJoin(roadmapVotes, eq(roadmapItems.id, roadmapVotes.roadmapItemId))
      .leftJoin(users, eq(roadmapItems.createdById, users.id))
      .where(whereCondition)
      .groupBy(roadmapItems.id, users.id)
      .orderBy(
        sql`CASE 
          WHEN ${roadmapItems.status} = 'in-progress' THEN 1 
          WHEN ${roadmapItems.status} = 'planned' THEN 2 
          WHEN ${roadmapItems.status} = 'completed' THEN 3 
          ELSE 4 
        END`,
        desc(sql`count(${roadmapVotes.id})`)
      );
    }
    
    const results = await query;
    
    // Format the response
    const formattedResults = results.map(({ roadmapItem, voteCount, creator }) => ({
      ...roadmapItem,
      voteCount: Number(voteCount || 0),
      creator: creator ? {
        id: creator.id,
        username: creator.username,
        avatarUrl: creator.avatarUrl
      } : null
    }));
    
    res.json(formattedResults);
  } catch (error) {
    console.error('Error fetching roadmap items:', error);
    res.status(500).json({ error: 'Failed to fetch roadmap items' });
  }
});

// Get single roadmap item with related data
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get the roadmap item
    const [item] = await db.select({
      roadmapItem: roadmapItems,
      voteCount: count(roadmapVotes.id),
      creator: users
    })
    .from(roadmapItems)
    .leftJoin(roadmapVotes, eq(roadmapItems.id, roadmapVotes.roadmapItemId))
    .leftJoin(users, eq(roadmapItems.createdById, users.id))
    .where(eq(roadmapItems.id, parseInt(id)))
    .groupBy(roadmapItems.id, users.id);
    
    if (!item) {
      return res.status(404).json({ error: 'Roadmap item not found' });
    }
    
    // Get comments for this item
    const comments = await db.select({
      comment: roadmapComments,
      user: users
    })
    .from(roadmapComments)
    .leftJoin(users, eq(roadmapComments.userId, users.id))
    .where(eq(roadmapComments.roadmapItemId, parseInt(id)))
    .orderBy(desc(roadmapComments.createdAt));
    
    // Check if the current user has voted for this item
    let hasVoted = false;
    if (req.isAuthenticated() && req.user) {
      const [vote] = await db
        .select()
        .from(roadmapVotes)
        .where(
          and(
            eq(roadmapVotes.roadmapItemId, parseInt(id)),
            eq(roadmapVotes.userId, req.user.id)
          )
        );
      
      hasVoted = !!vote;
    }
    
    // Format the response
    const formattedItem = {
      ...item.roadmapItem,
      voteCount: Number(item.voteCount || 0),
      creator: item.creator ? {
        id: item.creator.id,
        username: item.creator.username,
        avatarUrl: item.creator.avatarUrl
      } : null,
      comments: comments.map(c => ({
        ...c.comment,
        user: c.user ? {
          id: c.user.id,
          username: c.user.username,
          avatarUrl: c.user.avatarUrl
        } : null
      })),
      hasVoted
    };
    
    res.json(formattedItem);
  } catch (error) {
    console.error('Error fetching roadmap item:', error);
    res.status(500).json({ error: 'Failed to fetch roadmap item' });
  }
});

// Create new roadmap item (admin only)
router.post('/', requireAuth, async (req, res) => {
  try {
    // Check if user exists and is admin
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Only admins can create roadmap items' });
    }
    
    // Validate input
    const validationSchema = insertRoadmapItemSchema.extend({
      // Add client-side validation rules
      title: z.string().min(5).max(100),
      description: z.string().min(10),
      category: z.string().min(2).max(50),
      status: z.enum(['planned', 'in-progress', 'completed']),
    });
    
    const validatedData = validationSchema.parse({
      ...req.body,
      createdById: req.user.id,
      lastUpdatedById: req.user.id
    });
    
    // Insert the roadmap item
    const [newItem] = await db.insert(roadmapItems).values(validatedData).returning();
    
    res.status(201).json(newItem);
  } catch (error) {
    console.error('Error creating roadmap item:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.errors 
      });
    }
    
    res.status(500).json({ error: 'Failed to create roadmap item' });
  }
});

// Update roadmap item (admin only)
router.patch('/:id', requireAuth, async (req, res) => {
  try {
    // Check if user exists and is admin
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Only admins can update roadmap items' });
    }
    
    const { id } = req.params;
    
    // Check if item exists
    const [existingItem] = await db
      .select()
      .from(roadmapItems)
      .where(eq(roadmapItems.id, parseInt(id)));
    
    if (!existingItem) {
      return res.status(404).json({ error: 'Roadmap item not found' });
    }
    
    // Validate input
    const validationSchema = insertRoadmapItemSchema.partial().extend({
      title: z.string().min(5).max(100).optional(),
      description: z.string().min(10).optional(),
      category: z.string().min(2).max(50).optional(),
      status: z.enum(['planned', 'in-progress', 'completed']).optional(),
    });
    
    const validatedData = validationSchema.parse({
      ...req.body,
      lastUpdatedById: req.user.id,
      updatedAt: new Date()
    });
    
    // Update completedAt if status is changed to completed
    if (validatedData.status === 'completed' && existingItem.status !== 'completed') {
      validatedData.completedAt = new Date();
    }
    
    // Remove completedAt if status is changed from completed
    if (validatedData.status && validatedData.status !== 'completed' && existingItem.status === 'completed') {
      validatedData.completedAt = null;
    }
    
    // Update the roadmap item
    const [updatedItem] = await db
      .update(roadmapItems)
      .set(validatedData)
      .where(eq(roadmapItems.id, parseInt(id)))
      .returning();
    
    res.json(updatedItem);
  } catch (error) {
    console.error('Error updating roadmap item:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.errors 
      });
    }
    
    res.status(500).json({ error: 'Failed to update roadmap item' });
  }
});

// Delete roadmap item (admin only)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    // Check if user exists and is admin
    if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Only admins can delete roadmap items' });
    }
    
    const { id } = req.params;
    
    // Delete related comments first (to satisfy foreign key constraints)
    await db
      .delete(roadmapComments)
      .where(eq(roadmapComments.roadmapItemId, parseInt(id)));
    
    // Delete related votes
    await db
      .delete(roadmapVotes)
      .where(eq(roadmapVotes.roadmapItemId, parseInt(id)));
    
    // Delete the roadmap item
    const [deletedItem] = await db
      .delete(roadmapItems)
      .where(eq(roadmapItems.id, parseInt(id)))
      .returning();
    
    if (!deletedItem) {
      return res.status(404).json({ error: 'Roadmap item not found' });
    }
    
    res.json({ success: true, item: deletedItem });
  } catch (error) {
    console.error('Error deleting roadmap item:', error);
    res.status(500).json({ error: 'Failed to delete roadmap item' });
  }
});

// Add comment to roadmap item
router.post('/:id/comments', requireAuth, checkPermission('feature', 'suggest_roadmap_feature'), async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;
    
    // Validate input
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: 'Comment content is required' });
    }
    
    // User is already authenticated and authorized by middleware
    
    // Check if roadmap item exists
    const [item] = await db
      .select()
      .from(roadmapItems)
      .where(eq(roadmapItems.id, parseInt(id)));
    
    if (!item) {
      return res.status(404).json({ error: 'Roadmap item not found' });
    }
    
    // We already checked req.user exists above, but just to be explicit
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Add the comment
    const [newComment] = await db
      .insert(roadmapComments)
      .values({
        roadmapItemId: parseInt(id),
        userId: req.user.id,
        content
      })
      .returning();
    
    // Get user info to return with comment
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, req.user.id));
    
    res.status(201).json({
      ...newComment,
      user: {
        id: user.id,
        username: user.username,
        avatarUrl: user.avatarUrl
      }
    });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ error: 'Failed to add comment' });
  }
});

// Delete comment (owner or admin only)
router.delete('/comments/:commentId', requireAuth, async (req, res) => {
  try {
    const { commentId } = req.params;
    
    // Check if user exists
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Get the comment
    const [comment] = await db
      .select()
      .from(roadmapComments)
      .where(eq(roadmapComments.id, parseInt(commentId)));
    
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }
    
    // Check if user is the comment owner or an admin
    if (!req.user || (comment.userId !== req.user.id && !req.user.isAdmin)) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }
    
    // Delete the comment
    const [deletedComment] = await db
      .delete(roadmapComments)
      .where(eq(roadmapComments.id, parseInt(commentId)))
      .returning();
    
    res.json({ success: true, comment: deletedComment });
  } catch (error) {
    console.error('Error deleting comment:', error);
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

// Vote for a roadmap item (one vote per user per item)
router.post('/:id/vote', requireAuth, checkPermission('feature', 'suggest_roadmap_feature'), async (req, res) => {
  try {
    const { id } = req.params;
    
    // User is already authenticated and authorized by middleware
    
    // Check if roadmap item exists
    const [item] = await db
      .select()
      .from(roadmapItems)
      .where(eq(roadmapItems.id, parseInt(id)));
    
    if (!item) {
      return res.status(404).json({ error: 'Roadmap item not found' });
    }
    
    // Check if user has already voted
    const [existingVote] = await db
      .select()
      .from(roadmapVotes)
      .where(
        and(
          eq(roadmapVotes.roadmapItemId, parseInt(id)),
          eq(roadmapVotes.userId, req.user.id)
        )
      );
    
    if (existingVote) {
      return res.status(400).json({ error: 'You have already voted for this item' });
    }
    
    // Add the vote
    const [newVote] = await db
      .insert(roadmapVotes)
      .values({
        roadmapItemId: parseInt(id),
        userId: req.user.id
      })
      .returning();
    
    // Get updated vote count
    const [{ voteCount }] = await db
      .select({
        voteCount: count(roadmapVotes.id)
      })
      .from(roadmapVotes)
      .where(eq(roadmapVotes.roadmapItemId, parseInt(id)));
    
    res.status(201).json({
      success: true,
      vote: newVote,
      voteCount: Number(voteCount || 1)
    });
  } catch (error) {
    console.error('Error voting for roadmap item:', error);
    res.status(500).json({ error: 'Failed to vote for roadmap item' });
  }
});

// Remove vote from a roadmap item
router.delete('/:id/vote', requireAuth, checkPermission('feature', 'suggest_roadmap_feature'), async (req, res) => {
  try {
    const { id } = req.params;
    
    // User is already authenticated and authorized by middleware
    
    // Delete the vote
    const [deletedVote] = await db
      .delete(roadmapVotes)
      .where(
        and(
          eq(roadmapVotes.roadmapItemId, parseInt(id)),
          eq(roadmapVotes.userId, req.user.id)
        )
      )
      .returning();
    
    if (!deletedVote) {
      return res.status(404).json({ error: 'Vote not found' });
    }
    
    // Get updated vote count
    const [{ voteCount }] = await db
      .select({
        voteCount: count(roadmapVotes.id)
      })
      .from(roadmapVotes)
      .where(eq(roadmapVotes.roadmapItemId, parseInt(id)));
    
    res.json({
      success: true,
      voteCount: Number(voteCount || 0)
    });
  } catch (error) {
    console.error('Error removing vote:', error);
    res.status(500).json({ error: 'Failed to remove vote' });
  }
});

// Get roadmap statistics
router.get('/stats/summary', async (req, res) => {
  try {
    // Get counts by status
    const statusCounts = await db
      .select({
        status: roadmapItems.status,
        count: count()
      })
      .from(roadmapItems)
      .groupBy(roadmapItems.status);
    
    // Get counts by category
    const categoryCounts = await db
      .select({
        category: roadmapItems.category,
        count: count()
      })
      .from(roadmapItems)
      .groupBy(roadmapItems.category);
    
    // Get most voted items
    const topVoted = await db
      .select({
        id: roadmapItems.id,
        title: roadmapItems.title,
        status: roadmapItems.status,
        voteCount: count(roadmapVotes.id)
      })
      .from(roadmapItems)
      .leftJoin(roadmapVotes, eq(roadmapItems.id, roadmapVotes.roadmapItemId))
      .groupBy(roadmapItems.id)
      .orderBy(desc(sql`count(${roadmapVotes.id})`))
      .limit(5);
    
    // Get most recent comments
    const recentComments = await db
      .select({
        id: roadmapComments.id,
        content: roadmapComments.content,
        createdAt: roadmapComments.createdAt,
        roadmapItemId: roadmapComments.roadmapItemId,
        roadmapItemTitle: roadmapItems.title,
        userId: roadmapComments.userId,
        username: users.username
      })
      .from(roadmapComments)
      .innerJoin(roadmapItems, eq(roadmapComments.roadmapItemId, roadmapItems.id))
      .innerJoin(users, eq(roadmapComments.userId, users.id))
      .orderBy(desc(roadmapComments.createdAt))
      .limit(5);
    
    // Get recently completed items
    const recentlyCompleted = await db
      .select()
      .from(roadmapItems)
      .where(eq(roadmapItems.status, 'completed'))
      .orderBy(desc(roadmapItems.completedAt))
      .limit(5);
    
    res.json({
      statusCounts: statusCounts.reduce((acc: Record<string, number>, { status, count }) => {
        acc[status] = Number(count);
        return acc;
      }, {}),
      categoryCounts: categoryCounts.reduce((acc: Record<string, number>, { category, count }) => {
        acc[category] = Number(count);
        return acc;
      }, {}),
      topVoted: topVoted.map(item => ({
        ...item,
        voteCount: Number(item.voteCount || 0)
      })),
      recentComments,
      recentlyCompleted
    });
  } catch (error) {
    console.error('Error fetching roadmap statistics:', error);
    res.status(500).json({ error: 'Failed to fetch roadmap statistics' });
  }
});

// Get user's suggested roadmap items
router.get('/user/suggestions', requireAuth, checkPermission('feature', 'suggest_roadmap_feature'), async (req, res) => {
  try {
    // User is already authenticated and authorized by middleware
    
    // Get the user's suggested items
    const suggestions = await db.select({
      roadmapItem: roadmapItems,
      voteCount: count(roadmapVotes.id),
      creator: users,
      reviewer: users
    })
    .from(roadmapItems)
    .leftJoin(roadmapVotes, eq(roadmapItems.id, roadmapVotes.roadmapItemId))
    .leftJoin(users, eq(roadmapItems.createdById, users.id))
    .leftJoin(users, eq(roadmapItems.reviewedById, users.id), { alias: "reviewer" })
    .where(
      and(
        eq(roadmapItems.createdById, req.user.id),
        eq(roadmapItems.isUserSuggestion, true)
      )
    )
    .groupBy(roadmapItems.id, users.id)
    .orderBy(desc(roadmapItems.createdAt));
    
    // Format the response
    const formattedResults = suggestions.map(({ roadmapItem, voteCount, creator, reviewer }) => ({
      ...roadmapItem,
      voteCount: Number(voteCount || 0),
      creator: creator ? {
        id: creator.id,
        username: creator.username,
        avatarUrl: creator.avatarUrl
      } : null,
      reviewer: reviewer ? {
        id: reviewer.id,
        username: reviewer.username,
        avatarUrl: reviewer.avatarUrl
      } : null
    }));
    
    res.json(formattedResults);
  } catch (error) {
    console.error('Error fetching user suggestions:', error);
    res.status(500).json({ error: 'Failed to fetch user suggestions' });
  }
});

// Suggest new roadmap item (for registered users)
router.post('/suggest', requireAuth, checkPermission('feature', 'suggest_roadmap_feature'), async (req, res) => {
  try {
    console.log('Suggest roadmap item - Authentication check:', {
      isAuthenticated: req.isAuthenticated(),
      hasUser: !!req.user,
      userId: req.user?.id,
      authHeader: req.headers.authorization ? 'present' : 'missing'
    });
    
    // User is already authenticated and authorized by middleware
    
    // Validate input
    const validationSchema = insertRoadmapItemSchema.extend({
      // Add client-side validation rules
      title: z.string().min(5).max(100),
      description: z.string().min(10),
      category: z.string().min(2).max(50),
    });
    
    const validatedData = validationSchema.parse({
      ...req.body,
      createdById: req.user.id,
      lastUpdatedById: req.user.id,
      status: 'planned', // Default status for suggestions
      isUserSuggestion: true,
      approvalStatus: 'pending'
    });
    
    // Insert the roadmap item suggestion
    const [newItem] = await db.insert(roadmapItems).values(validatedData).returning();
    
    res.status(201).json(newItem);
  } catch (error) {
    console.error('Error creating roadmap suggestion:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Validation error', 
        details: error.errors 
      });
    }
    
    res.status(500).json({ error: 'Failed to create roadmap suggestion' });
  }
});

// Approve or reject a roadmap item suggestion (admin only)
router.patch('/:id/review', requireAuth, checkPermission('admin', 'roadmap_reviews'), async (req, res) => {
  try {
    // User is already authenticated and permission middleware ensures they are admin
    
    const { id } = req.params;
    const { approvalStatus, rejectionReason } = req.body;
    
    // Validate input
    if (!approvalStatus || !['approved', 'rejected'].includes(approvalStatus)) {
      return res.status(400).json({ error: 'Invalid approval status' });
    }
    
    // If rejecting, require a reason
    if (approvalStatus === 'rejected' && !rejectionReason) {
      return res.status(400).json({ error: 'Rejection reason is required' });
    }
    
    // Check if item exists and is a user suggestion
    const [existingItem] = await db
      .select()
      .from(roadmapItems)
      .where(and(
        eq(roadmapItems.id, parseInt(id)),
        eq(roadmapItems.isUserSuggestion, true)
      ));
    
    if (!existingItem) {
      return res.status(404).json({ error: 'Roadmap suggestion not found' });
    }
    
    // Update the roadmap item
    const [updatedItem] = await db
      .update(roadmapItems)
      .set({
        approvalStatus,
        rejectionReason: approvalStatus === 'rejected' ? rejectionReason : null,
        reviewedById: req.user.id,
        reviewedAt: new Date(),
        lastUpdatedById: req.user.id,
        updatedAt: new Date()
      })
      .where(eq(roadmapItems.id, parseInt(id)))
      .returning();
    
    res.json(updatedItem);
  } catch (error) {
    console.error('Error reviewing roadmap suggestion:', error);
    res.status(500).json({ error: 'Failed to review roadmap suggestion' });
  }
});

export default router;