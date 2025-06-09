import { Router } from 'express';
import { db } from '../db';
import { tournaments, tournamentParticipants, users } from '@shared/schema';
import { eq, desc, and, sql } from 'drizzle-orm';

const router = Router();

// Public endpoint for viewing tournaments
router.get('/public', async (req, res) => {
  try {
    const publicTournaments = await db.select()
      .from(tournaments)
      .where(eq(tournaments.isPrivate, false))
      .orderBy(desc(tournaments.createdAt));
    
    res.json(publicTournaments);
  } catch (error) {
    console.error('Error fetching public tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch public tournaments' });
  }
});

// Public endpoint for individual tournament details
router.get('/:id', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    const tournament = await db.select()
      .from(tournaments)
      .where(and(
        eq(tournaments.id, tournamentId),
        eq(tournaments.isPrivate, false)
      ))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    res.json(tournament[0]);
  } catch (error) {
    console.error('Error fetching tournament:', error);
    res.status(500).json({ error: 'Failed to fetch tournament' });
  }
});

// Public endpoint for tournament participants
router.get('/:id/participants', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Verify tournament exists and is public
    const tournament = await db.select()
      .from(tournaments)
      .where(and(
        eq(tournaments.id, tournamentId),
        eq(tournaments.isPrivate, false)
      ))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const participants = await db.select({
      id: tournamentParticipants.id,
      userId: tournamentParticipants.userId,
      registeredAt: tournamentParticipants.registrationDate,
      user: {
        id: users.id,
        username: users.username,
        avatarUrl: users.avatarUrl
      }
    })
    .from(tournamentParticipants)
    .leftJoin(users, eq(tournamentParticipants.userId, users.id))
    .where(eq(tournamentParticipants.tournamentId, tournamentId))
    .orderBy(desc(tournamentParticipants.registrationDate));

    res.json(participants);
  } catch (error) {
    console.error('Error fetching tournament participants:', error);
    res.status(500).json({ error: 'Failed to fetch tournament participants' });
  }
});

// Public endpoint for tournament registration
router.post('/:id/register', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Check if tournament exists and is public
    const tournament = await db.select()
      .from(tournaments)
      .where(and(
        eq(tournaments.id, tournamentId),
        eq(tournaments.isPrivate, false)
      ))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const tournamentData = tournament[0];

    // Check if registration is open
    const now = new Date();
    const regStart = new Date(tournamentData.registrationStartDate);
    const regEnd = new Date(tournamentData.registrationEndDate);

    if (now < regStart) {
      return res.status(400).json({ error: 'Registration has not started yet' });
    }

    if (now > regEnd) {
      return res.status(400).json({ error: 'Registration has ended' });
    }

    if (tournamentData.status !== 'open') {
      return res.status(400).json({ error: 'Tournament is not open for registration' });
    }

    // Check if user is already registered
    const existingRegistration = await db.select()
      .from(tournamentParticipants)
      .where(and(
        eq(tournamentParticipants.tournamentId, tournamentId),
        eq(tournamentParticipants.userId, req.user.id)
      ))
      .limit(1);

    if (existingRegistration.length > 0) {
      return res.status(400).json({ error: 'Already registered for this tournament' });
    }

    // Check participant limit
    if (tournamentData.maxParticipants) {
      const currentParticipants = await db.select({ count: sql`count(*)` })
        .from(tournamentParticipants)
        .where(eq(tournamentParticipants.tournamentId, tournamentId));

      const participantCount = parseInt(currentParticipants[0].count as string);
      if (participantCount >= tournamentData.maxParticipants) {
        return res.status(400).json({ error: 'Tournament is full' });
      }
    }

    // Register the user
    const newParticipant = await db.insert(tournamentParticipants)
      .values({
        tournamentId,
        userId: req.user.id,
        registrationDate: new Date()
      })
      .returning();

    res.json({ 
      success: true, 
      message: 'Successfully registered for tournament',
      participant: newParticipant[0]
    });

  } catch (error) {
    console.error('Error registering for tournament:', error);
    res.status(500).json({ error: 'Failed to register for tournament' });
  }
});

// Public endpoint to check user registration status
router.get('/:id/my-registration', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.json(null);
    }

    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    const registration = await db.select({
      id: tournamentParticipants.id,
      userId: tournamentParticipants.userId,
      registeredAt: tournamentParticipants.registrationDate,
      user: {
        id: users.id,
        username: users.username,
        avatarUrl: users.avatarUrl
      }
    })
    .from(tournamentParticipants)
    .leftJoin(users, eq(tournamentParticipants.userId, users.id))
    .where(and(
      eq(tournamentParticipants.tournamentId, tournamentId),
      eq(tournamentParticipants.userId, req.user.id)
    ))
    .limit(1);

    res.json(registration.length > 0 ? registration[0] : null);
  } catch (error) {
    console.error('Error checking registration status:', error);
    res.status(500).json({ error: 'Failed to check registration status' });
  }
});

// Admin validation middleware
const validateAdminOnly = async (req: any, res: any, next: any) => {
  try {
    if (!req.user || req.user.id === -1 || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }
    next();
  } catch (error) {
    console.error('Error validating admin access:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// Apply admin validation to remaining routes
router.use(validateAdminOnly);

// Get all tournaments (admin only)
router.get('/', async (req, res) => {
  try {
    const allTournaments = await db.select()
      .from(tournaments)
      .orderBy(desc(tournaments.createdAt));
    
    res.json(allTournaments);
  } catch (error) {
    console.error('Error fetching tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
});

export default router;