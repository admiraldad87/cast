import { Router } from 'express';
import { db } from '../db';
import { 
  tournaments, 
  tournamentParticipants, 
  tournamentDiscussions, 
  tournamentPayments, 
  tournamentCatchSubmissions,
  users 
} from '@shared/schema';
import { eq, desc, and, sql, count } from 'drizzle-orm';
import { z } from 'zod';

const router = Router();

// IMPORTANT: Specific routes must come before parameterized routes
// Get tournaments created by the current user
router.get('/my-tournaments', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userTournaments = await db
      .select({
        id: tournaments.id,
        name: tournaments.name,
        description: tournaments.description,
        startDate: tournaments.startDate,
        endDate: tournaments.endDate,
        registrationStartDate: tournaments.registrationStartDate,
        registrationEndDate: tournaments.registrationEndDate,
        location: tournaments.location,
        maxParticipants: tournaments.maxParticipants,
        entryFee: tournaments.entryFee,
        prizePool: tournaments.prizePool,
        status: tournaments.status,
        tournamentType: tournaments.tournamentType,
        logoUrl: tournaments.logoUrl,
        bannerUrl: tournaments.bannerUrl,
        isPrivate: tournaments.isPrivate,
        rules: tournaments.rules,
        paymentMethod: tournaments.paymentMethod,
        requiresPayment: tournaments.requiresPayment,
        paymentInstructions: tournaments.paymentInstructions,
        createdBy: tournaments.createdBy,
        participantCount: sql<number>`(
          SELECT COUNT(*) FROM ${tournamentParticipants} 
          WHERE ${tournamentParticipants.tournamentId} = ${tournaments.id}
        )`,
        totalRevenue: sql<number>`(
          SELECT COALESCE(SUM(${tournamentPayments.amount}), 0) 
          FROM ${tournamentPayments} 
          WHERE ${tournamentPayments.tournamentId} = ${tournaments.id} 
          AND ${tournamentPayments.paymentStatus} = 'completed'
        )`
      })
      .from(tournaments)
      .where(eq(tournaments.createdBy, req.user.id))
      .orderBy(desc(tournaments.createdAt));

    res.json(userTournaments);
  } catch (error) {
    console.error('Error fetching user tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
});

// Cancel a tournament (creator only)
router.put('/:id/cancel', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Check if user owns the tournament or is admin
    const tournament = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    if (tournament[0].createdBy !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: 'Not authorized to cancel this tournament' });
    }

    // Update tournament status to cancelled
    const [updatedTournament] = await db
      .update(tournaments)
      .set({ 
        status: 'cancelled',
        updatedAt: new Date()
      })
      .where(eq(tournaments.id, tournamentId))
      .returning();

    res.json(updatedTournament);
  } catch (error) {
    console.error('Error cancelling tournament:', error);
    res.status(500).json({ error: 'Failed to cancel tournament' });
  }
});

// Delete a tournament (creator only - removes from public view but preserves data for admins)
router.delete('/:id', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Check if user owns the tournament
    const tournament = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    if (tournament[0].createdBy !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to delete this tournament' });
    }

    // Mark as private and add deleted flag (preserves data for admins)
    const [updatedTournament] = await db
      .update(tournaments)
      .set({ 
        isPrivate: true,
        status: 'cancelled',
        updatedAt: new Date()
      })
      .where(eq(tournaments.id, tournamentId))
      .returning();

    res.json({ message: 'Tournament deleted successfully', tournament: updatedTournament });
  } catch (error) {
    console.error('Error deleting tournament:', error);
    res.status(500).json({ error: 'Failed to delete tournament' });
  }
});

// Get tournament financials (creator only)
router.get('/:id/financials', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Check if user owns the tournament or is admin
    const tournament = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    if (tournament[0].createdBy !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({ error: 'Not authorized to view tournament financials' });
    }

    // Get payment summary
    const paymentSummary = await db
      .select({
        totalRevenue: sql<number>`COALESCE(SUM(${tournamentPayments.amount}), 0)`,
        totalFees: sql<number>`COALESCE(SUM(${tournamentPayments.platformFee}), 0)`,
        paypalPayments: sql<number>`COALESCE(SUM(CASE WHEN ${tournamentPayments.paymentMethod} = 'paypal' THEN ${tournamentPayments.amount} ELSE 0 END), 0)`,
        creditCardPayments: sql<number>`COALESCE(SUM(CASE WHEN ${tournamentPayments.paymentMethod} = 'credit_card' THEN ${tournamentPayments.amount} ELSE 0 END), 0)`,
        bassCoinPayments: sql<number>`COALESCE(SUM(CASE WHEN ${tournamentPayments.paymentMethod} = 'bass_coins' THEN ${tournamentPayments.amount} ELSE 0 END), 0)`,
        pendingPayments: sql<number>`COALESCE(SUM(CASE WHEN ${tournamentPayments.paymentStatus} = 'pending' THEN ${tournamentPayments.amount} ELSE 0 END), 0)`,
        completedPayments: sql<number>`COALESCE(SUM(CASE WHEN ${tournamentPayments.paymentStatus} = 'completed' THEN ${tournamentPayments.amount} ELSE 0 END), 0)`
      })
      .from(tournamentPayments)
      .where(eq(tournamentPayments.tournamentId, tournamentId));

    // Get participant count
    const participantCount = await db
      .select({ count: count() })
      .from(tournamentParticipants)
      .where(eq(tournamentParticipants.tournamentId, tournamentId));

    res.json({
      tournament: tournament[0],
      financials: paymentSummary[0],
      participantCount: participantCount[0].count
    });
  } catch (error) {
    console.error('Error fetching tournament financials:', error);
    res.status(500).json({ error: 'Failed to fetch tournament financials' });
  }
});

// Get tournament discussions (creator can see all, participants can see their accessible ones)
router.get('/:id/discussions', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const tournamentId = parseInt(req.params.id);
    const isPublic = req.query.type === 'public';

    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Check if user owns the tournament
    const tournament = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const isCreator = tournament[0].createdBy === req.user.id;

    // Check if user is participant for private discussions
    if (!isPublic && !isCreator) {
      const participation = await db.select()
        .from(tournamentParticipants)
        .where(and(
          eq(tournamentParticipants.tournamentId, tournamentId),
          eq(tournamentParticipants.userId, req.user.id)
        ))
        .limit(1);

      if (participation.length === 0) {
        return res.status(403).json({ error: 'Must be registered to view private discussions' });
      }
    }

    const discussions = await db
      .select({
        id: tournamentDiscussions.id,
        message: tournamentDiscussions.message,
        isPublic: tournamentDiscussions.isPublic,
        isPinned: tournamentDiscussions.isPinned,
        createdAt: tournamentDiscussions.createdAt,
        updatedAt: tournamentDiscussions.updatedAt,
        user: {
          id: users.id,
          username: users.username,
          avatarUrl: users.avatarUrl
        }
      })
      .from(tournamentDiscussions)
      .leftJoin(users, eq(tournamentDiscussions.userId, users.id))
      .where(and(
        eq(tournamentDiscussions.tournamentId, tournamentId),
        eq(tournamentDiscussions.isPublic, isPublic)
      ))
      .orderBy(desc(tournamentDiscussions.isPinned), desc(tournamentDiscussions.createdAt));

    res.json(discussions);
  } catch (error) {
    console.error('Error fetching tournament discussions:', error);
    res.status(500).json({ error: 'Failed to fetch discussions' });
  }
});

// Post a new discussion message
router.post('/:id/discussions', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    const messageSchema = z.object({
      message: z.string().min(1, 'Message is required'),
      isPublic: z.boolean().default(true),
      isPinned: z.boolean().default(false)
    });

    const { message, isPublic, isPinned } = messageSchema.parse(req.body);

    // Check tournament access
    const tournament = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const isCreator = tournament[0].createdBy === req.user.id;

    // Only creators can pin messages
    if (isPinned && !isCreator) {
      return res.status(403).json({ error: 'Only tournament creators can pin messages' });
    }

    // Check participant access for private messages
    if (!isPublic && !isCreator) {
      const participation = await db.select()
        .from(tournamentParticipants)
        .where(and(
          eq(tournamentParticipants.tournamentId, tournamentId),
          eq(tournamentParticipants.userId, req.user.id)
        ))
        .limit(1);

      if (participation.length === 0) {
        return res.status(403).json({ error: 'Must be registered to post private messages' });
      }
    }

    const [newDiscussion] = await db
      .insert(tournamentDiscussions)
      .values({
        tournamentId,
        userId: req.user.id,
        message,
        isPublic,
        isPinned
      })
      .returning();

    res.status(201).json(newDiscussion);
  } catch (error) {
    console.error('Error creating discussion:', error);
    res.status(500).json({ error: 'Failed to create discussion' });
  }
});

export default router;