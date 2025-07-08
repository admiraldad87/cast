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

// Get tournaments created by the current user
router.get('/my-tournaments', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const userTournaments = await db.select()
      .from(tournaments)
      .where(eq(tournaments.createdBy, req.user.id))
      .orderBy(desc(tournaments.createdAt));
    
    res.json(userTournaments);
  } catch (error) {
    console.error('Error fetching user tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
});

// Get specific tournament for management by owner - MUST be before /:id route
router.get('/my-tournaments/:id/manage', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Get tournament details - only if user owns the tournament
    const tournament = await db
      .select()
      .from(tournaments)
      .where(and(
        eq(tournaments.id, tournamentId),
        eq(tournaments.createdBy, req.user.id)
      ))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found or access denied' });
    }

    res.json(tournament[0]);
  } catch (error) {
    console.error('Error fetching tournament for management:', error);
    res.status(500).json({ error: 'Failed to fetch tournament' });
  }
});

// Public endpoint for individual tournament details
router.get('/:id', async (req, res) => {
  try {
    // Explicitly reject paths that should be handled by specific routes
    if (req.params.id === 'my-tournaments' || req.params.id === 'public') {
      return res.status(404).json({ error: 'Route not found' });
    }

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

// User tournament creation endpoint
router.post('/create', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const {
      name,
      description,
      startDate,
      endDate,
      registrationStartDate,
      registrationEndDate,
      location,
      maxParticipants,
      entryFee,
      prizePool,
      rules,
      creekId,
      isPrivate,
      tournamentType,
      paymentMethods,
      communicationMethods
    } = req.body;

    // Validate required fields
    if (!name || !startDate || !endDate || !registrationStartDate || !registrationEndDate) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    const regStart = new Date(registrationStartDate);
    const regEnd = new Date(registrationEndDate);

    if (start >= end) {
      return res.status(400).json({ error: 'Start date must be before end date' });
    }

    if (regStart >= regEnd) {
      return res.status(400).json({ error: 'Registration start must be before registration end' });
    }

    if (regEnd > start) {
      return res.status(400).json({ error: 'Registration must end before tournament starts' });
    }

    const newTournament = await db.insert(tournaments)
      .values({
        name,
        description,
        startDate: start,
        endDate: end,
        registrationStartDate: regStart,
        registrationEndDate: regEnd,
        location,
        maxParticipants: maxParticipants || 100,
        entryFee: entryFee ? Math.floor(Number(entryFee)) : 0,
        prizePool: prizePool ? Math.floor(Number(prizePool)) : 0,
        rules,
        createdBy: req.user.id,
        creekId: creekId,
        isPrivate: isPrivate || false,
        tournamentType: tournamentType || 'standard',
        status: 'draft',
        isAdminOnly: false, // User-created tournaments are not admin-only
        paymentMethods: paymentMethods || [],
        communicationMethods: communicationMethods || []
      })
      .returning();

    res.json({ 
      success: true, 
      message: 'Tournament created successfully',
      tournament: newTournament[0]
    });

  } catch (error) {
    console.error('Tournament creation error details:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : 'No stack trace',
      body: req.body,
      user: req.user
    });
    res.status(500).json({ 
      error: 'Failed to create tournament',
      details: error instanceof Error ? error.message : String(error)
    });
  }
});

// Update user's own tournament
router.put('/:id/update', async (req, res) => {
  try {
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Verify user owns this tournament
    const tournament = await db.select()
      .from(tournaments)
      .where(and(
        eq(tournaments.id, tournamentId),
        eq(tournaments.createdBy, req.user.id)
      ))
      .limit(1);

    if (tournament.length === 0) {
      return res.status(404).json({ error: 'Tournament not found or access denied' });
    }

    const updateData = { ...req.body };
    delete updateData.id; // Don't allow ID updates
    delete updateData.createdBy; // Don't allow changing creator

    console.log('Raw update data:', updateData);

    // Convert date strings to Date objects
    if (updateData.startDate !== undefined) {
      updateData.startDate = new Date(updateData.startDate);
    }
    if (updateData.endDate !== undefined) {
      updateData.endDate = new Date(updateData.endDate);
    }
    if (updateData.registrationStartDate !== undefined) {
      updateData.registrationStartDate = new Date(updateData.registrationStartDate);
    }
    if (updateData.registrationEndDate !== undefined) {
      updateData.registrationEndDate = new Date(updateData.registrationEndDate);
    }

    // Convert numeric fields to integers (no decimals)
    if (updateData.entryFee !== undefined) {
      updateData.entryFee = Math.floor(Number(updateData.entryFee));
    }
    if (updateData.prizePool !== undefined) {
      updateData.prizePool = Math.floor(Number(updateData.prizePool));
    }

    // Handle JSON fields properly - they come as arrays from the client
    if (updateData.paymentMethods !== undefined) {
      if (Array.isArray(updateData.paymentMethods)) {
        console.log('Payment methods as array:', updateData.paymentMethods);
        updateData.paymentMethods = JSON.stringify(updateData.paymentMethods);
      } else if (typeof updateData.paymentMethods === 'string') {
        // Already a string, keep as is
        console.log('Payment methods as string:', updateData.paymentMethods);
      }
    }

    if (updateData.communicationMethods !== undefined) {
      if (Array.isArray(updateData.communicationMethods)) {
        console.log('Communication methods as array:', updateData.communicationMethods);
        updateData.communicationMethods = JSON.stringify(updateData.communicationMethods);
      } else if (typeof updateData.communicationMethods === 'string') {
        // Already a string, keep as is
        console.log('Communication methods as string:', updateData.communicationMethods);
      }
    }

    updateData.updatedAt = new Date();

    console.log('Final update data before database:', updateData);

    const updatedTournament = await db.update(tournaments)
      .set(updateData)
      .where(eq(tournaments.id, tournamentId))
      .returning();

    res.json({
      success: true,
      message: 'Tournament updated successfully',
      tournament: updatedTournament[0]
    });

  } catch (error) {
    console.error('Error updating tournament:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : 'No stack trace',
      tournamentId: parseInt(req.params.id),
      updateData: req.body,
      user: req.user
    });
    res.status(500).json({ 
      error: 'Failed to update tournament',
      details: error instanceof Error ? error.message : String(error)
    });
  }
});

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