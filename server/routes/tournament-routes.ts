import { Router } from 'express';
import { db } from '../db';
import { tournaments, tournamentParticipants, tournamentPayments, users } from '@shared/schema';
import { eq, desc, and, sql } from 'drizzle-orm';
import { z } from 'zod';
import { requireAuth } from '../jwt-auth';

const router = Router();

// IMPORTANT: Specific routes MUST come before parameterized routes to avoid conflicts

// Get tournaments created by the current user
router.get('/my-tournaments', requireAuth, async (req, res) => {
  try {
    console.log('Tournament route accessed: GET /my-tournaments');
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
        createdAt: tournaments.createdAt,
        participantCount: sql<number>`CAST(COUNT(DISTINCT ${tournamentParticipants.userId}) AS INTEGER)`,
        totalRevenue: sql<number>`CAST(COALESCE(SUM(${tournamentPayments.amount}), 0) AS INTEGER)`
      })
      .from(tournaments)
      .leftJoin(tournamentParticipants, eq(tournaments.id, tournamentParticipants.tournamentId))
      .leftJoin(tournamentPayments, eq(tournaments.id, tournamentPayments.tournamentId))
      .where(eq(tournaments.createdBy, req.user.id))
      .groupBy(tournaments.id)
      .orderBy(desc(tournaments.createdAt));

    res.json(userTournaments);
  } catch (error) {
    console.error('Error fetching user tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
});

// Get specific tournament for management by owner
router.get('/my-tournaments/:id/manage', requireAuth, async (req, res) => {
  try {
    console.log('Tournament route accessed: GET /my-tournaments/:id/manage');
    if (!req.user || req.user.id === -1) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const tournamentId = parseInt(req.params.id);
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Get tournament details with participant info - only if user owns the tournament
    const tournament = await db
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
        createdAt: tournaments.createdAt,
        updatedAt: tournaments.updatedAt,
        creekId: tournaments.creekId,
        isAdminOnly: tournaments.isAdminOnly,
        paymentMethods: tournaments.paymentMethods,
        communicationMethods: tournaments.communicationMethods,
        stripeProductId: tournaments.stripeProductId,
        paypalButtonId: tournaments.paypalButtonId
      })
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

// Public endpoint for individual tournament details (strict numeric check to avoid my-tournaments conflict)
router.get('/:id', async (req, res) => {
  try {
    // Explicitly reject non-numeric IDs to avoid conflicts with specific routes
    if (req.params.id === 'my-tournaments' || req.params.id === 'public' || req.params.id === 'user') {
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
        registeredAt: new Date()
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
      registeredAt: tournamentParticipants.registeredAt,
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

// Get tournaments created by the current user (MUST be before admin middleware)
router.get('/user/created', async (req, res) => {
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
        entryFee: tournaments.entryFee,
        maxParticipants: tournaments.maxParticipants,
        status: tournaments.status,
        createdAt: tournaments.createdAt,
        participantCount: sql<number>`CAST(COUNT(DISTINCT ${tournamentParticipants.userId}) AS INTEGER)`,
        totalRevenue: sql<number>`CAST(COALESCE(SUM(${tournamentPayments.amount}), 0) AS INTEGER)`
      })
      .from(tournaments)
      .leftJoin(tournamentParticipants, eq(tournaments.id, tournamentParticipants.tournamentId))
      .leftJoin(tournamentPayments, eq(tournaments.id, tournamentPayments.tournamentId))
      .where(eq(tournaments.createdBy, req.user.id))
      .groupBy(tournaments.id)
      .orderBy(desc(tournaments.createdAt));

    res.json(userTournaments);
  } catch (error) {
    console.error('Error fetching user tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
});

// Validate user is admin using the existing middleware pattern
const validateAdminOnly = async (req, res, next) => {
  try {
    console.log('Tournament Admin Check - User:', req.user ? `${req.user.username} (admin: ${req.user.isAdmin})` : 'none');
    
    // Check if the user is authenticated and is an admin
    if (!req.user || req.user.id === -1 || !req.user.isAdmin) {
      console.log('Tournament Admin Check - Access denied');
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }
    
    console.log('Tournament Admin Check - Access granted');
    next();
  } catch (error) {
    console.error('Error validating admin access:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// Get public tournaments (accessible to all users)
router.get('/', async (req, res) => {
  try {
    console.log('Tournament route accessed: GET / (public tournaments)');
    // Only show public tournaments to regular users - simplified for now
    const publicTournaments = await db.select({
      id: tournaments.id,
      name: tournaments.name,
      description: tournaments.description,
      startDate: tournaments.startDate,
      endDate: tournaments.endDate,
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
      createdBy: tournaments.createdBy,
      createdAt: tournaments.createdAt
    })
      .from(tournaments)
      .where(eq(tournaments.isPrivate, false))
      .orderBy(desc(tournaments.createdAt));
    
    console.log(`Found ${publicTournaments.length} public tournaments`);
    res.json(publicTournaments);
  } catch (error) {
    console.error('Error fetching tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
});

// Get all tournaments including private ones (admin only)
router.get('/all', validateAdminOnly, async (req, res) => {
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

// Get a single tournament by ID
router.get('/:id', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const [tournament] = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));
    
    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }
    
    res.json(tournament);
  } catch (error) {
    console.error('Error fetching tournament:', error);
    res.status(500).json({ error: 'Failed to fetch tournament' });
  }
});

// Create a new tournament
router.post('/', requireAuth, async (req, res) => {
  try {
    console.log('Tournament creation request received:', req.body);
    console.log('User:', req.user ? `${req.user.username} (admin: ${req.user.isAdmin})` : 'none');
    
    const tournamentSchema = z.object({
      name: z.string().min(1, 'Tournament name is required'),
      description: z.string().optional(),
      startDate: z.string().transform(s => new Date(s)),
      endDate: z.string().transform(s => new Date(s)),
      registrationStartDate: z.string().transform(s => new Date(s)),
      registrationEndDate: z.string().transform(s => new Date(s)),
      location: z.string().optional(),
      maxParticipants: z.number().int().positive().optional(),
      entryFee: z.string().optional(),
      prizePool: z.string().optional(),
      rules: z.string().optional(),
      status: z.enum(['draft', 'open', 'in-progress', 'completed', 'cancelled']).default('draft'),
      creekId: z.number().int().positive().optional(),
      isPrivate: z.boolean().default(false),
      tournamentType: z.enum(['standard', 'team', 'special']).default('standard'),
      logoUrl: z.string().optional(),
      bannerUrl: z.string().optional(),
      isAdminOnly: z.boolean().default(false),
      paymentMethods: z.array(z.string()).optional(),
      communicationMethods: z.array(z.string()).optional(),
      paypalEmail: z.string().optional(),
      paymentInstructions: z.string().optional(),
      requiresPayment: z.boolean().default(false)
    });

    const validatedData = tournamentSchema.parse(req.body);
    
    // Add the current user as the creator
    const [newTournament] = await db.insert(tournaments)
      .values({
        name: validatedData.name,
        description: validatedData.description,
        start_date: validatedData.startDate,
        end_date: validatedData.endDate,
        registration_start_date: validatedData.registrationStartDate,
        registration_end_date: validatedData.registrationEndDate,
        location: validatedData.location,
        max_participants: validatedData.maxParticipants,
        entry_fee: validatedData.entryFee,
        prize_pool: validatedData.prizePool,
        rules: validatedData.rules,
        status: validatedData.status,
        creek_id: validatedData.creekId,
        is_private: validatedData.isPrivate,
        tournament_type: validatedData.tournamentType,
        logo_url: validatedData.logoUrl,
        banner_url: validatedData.bannerUrl,
        is_admin_only: validatedData.isAdminOnly,
        payment_methods: validatedData.paymentMethods ? JSON.stringify(validatedData.paymentMethods) : null,
        communication_methods: validatedData.communicationMethods ? JSON.stringify(validatedData.communicationMethods) : null,
        paypal_email: validatedData.paypalEmail,
        payment_instructions: validatedData.paymentInstructions,
        requires_payment: validatedData.requiresPayment,
        created_by: req.user!.id,
        created_at: new Date(),
        updated_at: new Date()
      })
      .returning();
    
    res.status(201).json(newTournament);
  } catch (error) {
    console.error('Error creating tournament:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create tournament' });
  }
});

// Update a tournament (requires auth - creator or admin)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const tournamentSchema = z.object({
      name: z.string().min(1, 'Tournament name is required').optional(),
      description: z.string().optional(),
      startDate: z.string().transform(s => new Date(s)).optional(),
      endDate: z.string().transform(s => new Date(s)).optional(),
      registrationStartDate: z.string().transform(s => new Date(s)).optional(),
      registrationEndDate: z.string().transform(s => new Date(s)).optional(),
      location: z.string().optional(),
      maxParticipants: z.number().int().positive().optional(),
      entryFee: z.number().nonnegative().optional(),
      prizePool: z.number().nonnegative().optional(),
      rules: z.string().optional(),
      status: z.enum(['draft', 'open', 'in-progress', 'completed', 'cancelled']).optional(),
      creekId: z.number().int().positive().optional(),
      isPrivate: z.boolean().optional(),
      tournamentType: z.enum(['standard', 'team', 'special']).optional(),
      logoUrl: z.string().optional(),
      bannerUrl: z.string().optional(),
      isAdminOnly: z.boolean().optional(),
    });

    const validatedData = tournamentSchema.parse(req.body);
    
    const [existingTournament] = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));
    
    if (!existingTournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }
    
    const [updatedTournament] = await db.update(tournaments)
      .set({
        ...validatedData,
        updatedAt: new Date()
      })
      .where(eq(tournaments.id, tournamentId))
      .returning();
    
    res.json(updatedTournament);
  } catch (error) {
    console.error('Error updating tournament:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to update tournament' });
  }
});

// Delete a tournament
router.delete('/:id', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const [existingTournament] = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));
    
    if (!existingTournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }
    
    await db.delete(tournaments)
      .where(eq(tournaments.id, tournamentId));
    
    res.json({ message: 'Tournament deleted successfully' });
  } catch (error) {
    console.error('Error deleting tournament:', error);
    res.status(500).json({ error: 'Failed to delete tournament' });
  }
});

// Get tournament participants
router.get('/:id/participants', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const participants = await db.select({
      id: tournamentParticipants.id,
      tournamentId: tournamentParticipants.tournamentId,
      userId: tournamentParticipants.userId,
      registrationDate: tournamentParticipants.registrationDate,
      status: tournamentParticipants.status,
      teamName: tournamentParticipants.teamName,
      user: {
        id: users.id,
        username: users.username,
        email: users.email,
        avatarUrl: users.avatarUrl
      }
    })
      .from(tournamentParticipants)
      .leftJoin(users, eq(tournamentParticipants.userId, users.id))
      .where(eq(tournamentParticipants.tournamentId, tournamentId));
    
    res.json(participants);
  } catch (error) {
    console.error('Error fetching tournament participants:', error);
    res.status(500).json({ error: 'Failed to fetch tournament participants' });
  }
});

// Add a participant to a tournament
router.post('/:id/participants', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const participantSchema = z.object({
      userId: z.number().int().positive(),
      status: z.enum(['registered', 'checked-in', 'disqualified', 'withdrawn']).default('registered'),
      paymentStatus: z.enum(['pending', 'completed', 'refunded']).default('pending'),
      boatNumber: z.number().int().positive().optional(),
      teamName: z.string().optional(),
      notes: z.string().optional()
    });

    const validatedData = participantSchema.parse(req.body);
    
    // Check if tournament exists
    const [tournament] = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));
    
    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }
    
    // Check if user is already registered for this tournament
    const [existingParticipant] = await db.select()
      .from(tournamentParticipants)
      .where(
        and(
          eq(tournamentParticipants.tournamentId, tournamentId),
          eq(tournamentParticipants.userId, validatedData.userId)
        )
      );
    
    if (existingParticipant) {
      return res.status(400).json({ error: 'User is already registered for this tournament' });
    }
    
    const [newParticipant] = await db.insert(tournamentParticipants)
      .values({
        ...validatedData,
        tournamentId,
        registrationDate: new Date()
      })
      .returning();
    
    res.status(201).json(newParticipant);
  } catch (error) {
    console.error('Error adding participant:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to add participant' });
  }
});

// Submit a catch for a tournament
router.post('/:tournamentId/catches', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const catchSchema = z.object({
      participantId: z.number().int().positive(),
      length: z.number().positive(),
      weight: z.number().positive().optional(),
      species: z.string().min(1),
      photoUrl: z.string().min(1),
      location: z.string().optional(),
      notes: z.string().optional()
    });

    const validatedData = catchSchema.parse(req.body);
    
    // Check if tournament exists
    const [tournament] = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));
    
    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }
    
    // Check if participant exists
    const [participant] = await db.select()
      .from(tournamentParticipants)
      .where(
        and(
          eq(tournamentParticipants.id, validatedData.participantId),
          eq(tournamentParticipants.tournamentId, tournamentId)
        )
      );
    
    if (!participant) {
      return res.status(404).json({ error: 'Participant not found in this tournament' });
    }
    
    const [newCatch] = await db.insert(tournamentCatches)
      .values({
        ...validatedData,
        tournamentId,
        submissionTime: new Date(),
        approvalStatus: 'pending'
      })
      .returning();
    
    res.status(201).json(newCatch);
  } catch (error) {
    console.error('Error submitting catch:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to submit catch' });
  }
});

// Get all catches for a tournament
router.get('/:tournamentId/catches', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const catches = await db.select()
      .from(tournamentCatches)
      .where(eq(tournamentCatches.tournamentId, tournamentId))
      .orderBy(desc(tournamentCatches.submissionTime));
    
    res.json(catches);
  } catch (error) {
    console.error('Error fetching tournament catches:', error);
    res.status(500).json({ error: 'Failed to fetch tournament catches' });
  }
});

// Approve/Reject a catch
router.patch('/:tournamentId/catches/:catchId/review', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    const catchId = parseInt(req.params.catchId);
    
    if (isNaN(tournamentId) || isNaN(catchId)) {
      return res.status(400).json({ error: 'Invalid ID' });
    }
    
    const reviewSchema = z.object({
      approvalStatus: z.enum(['approved', 'rejected']),
      notes: z.string().optional()
    });

    const validatedData = reviewSchema.parse(req.body);
    
    // Check if catch exists
    const [existingCatch] = await db.select()
      .from(tournamentCatches)
      .where(
        and(
          eq(tournamentCatches.id, catchId),
          eq(tournamentCatches.tournamentId, tournamentId)
        )
      );
    
    if (!existingCatch) {
      return res.status(404).json({ error: 'Catch not found' });
    }
    
    const [updatedCatch] = await db.update(tournamentCatches)
      .set({
        approvalStatus: validatedData.approvalStatus,
        approvedBy: req.user.id,
        approvedAt: new Date(),
        notes: validatedData.notes || existingCatch.notes
      })
      .where(eq(tournamentCatches.id, catchId))
      .returning();
    
    // If catch is approved, update leaderboard
    if (validatedData.approvalStatus === 'approved') {
      await updateTournamentLeaderboard(tournamentId, existingCatch.participantId);
    }
    
    res.json(updatedCatch);
  } catch (error) {
    console.error('Error reviewing catch:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to review catch' });
  }
});

// Helper function to update tournament leaderboard
async function updateTournamentLeaderboard(tournamentId: number, participantId: number) {
  try {
    // Get all approved catches for the participant
    const approvedCatches = await db.select()
      .from(tournamentCatches)
      .where(
        and(
          eq(tournamentCatches.tournamentId, tournamentId),
          eq(tournamentCatches.participantId, participantId),
          eq(tournamentCatches.approvalStatus, 'approved')
        )
      );
    
    // Calculate totals
    const totalCatches = approvedCatches.length;
    const totalWeight = approvedCatches.reduce((sum, c) => sum + (c.weight || 0), 0);
    const largestCatch = approvedCatches.reduce((max, c) => Math.max(max, c.length || 0), 0);
    
    // Check if entry already exists
    const [existingEntry] = await db.select()
      .from(tournamentLeaderboard)
      .where(
        and(
          eq(tournamentLeaderboard.tournamentId, tournamentId),
          eq(tournamentLeaderboard.participantId, participantId)
        )
      );
    
    if (existingEntry) {
      // Update existing entry
      await db.update(tournamentLeaderboard)
        .set({
          totalCatches,
          totalWeight,
          largestCatch,
          lastUpdated: new Date()
        })
        .where(eq(tournamentLeaderboard.id, existingEntry.id));
    } else {
      // Create new entry
      await db.insert(tournamentLeaderboard)
        .values({
          tournamentId,
          participantId,
          totalCatches,
          totalWeight,
          largestCatch,
          lastUpdated: new Date()
        });
    }
    
    // Update rankings
    await updateTournamentRankings(tournamentId);
  } catch (error) {
    console.error('Error updating leaderboard:', error);
    throw error;
  }
}

// Helper function to update tournament rankings
async function updateTournamentRankings(tournamentId: number) {
  try {
    // Get all leaderboard entries for the tournament
    const leaderboardEntries = await db.select()
      .from(tournamentLeaderboard)
      .where(eq(tournamentLeaderboard.tournamentId, tournamentId))
      .orderBy(desc(tournamentLeaderboard.totalWeight));
    
    // Update ranks
    for (let i = 0; i < leaderboardEntries.length; i++) {
      await db.update(tournamentLeaderboard)
        .set({ rank: i + 1 })
        .where(eq(tournamentLeaderboard.id, leaderboardEntries[i].id));
    }
  } catch (error) {
    console.error('Error updating rankings:', error);
    throw error;
  }
}

// Get tournament leaderboard
router.get('/:tournamentId/leaderboard', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const leaderboard = await db.select()
      .from(tournamentLeaderboard)
      .where(eq(tournamentLeaderboard.tournamentId, tournamentId))
      .orderBy(tournamentLeaderboard.rank);
    
    res.json(leaderboard);
  } catch (error) {
    console.error('Error fetching tournament leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch tournament leaderboard' });
  }
});

// Add an announcement to a tournament
router.post('/:tournamentId/announcements', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const announcementSchema = z.object({
      title: z.string().min(1),
      content: z.string().min(1),
      isPinned: z.boolean().default(false),
      isEmergency: z.boolean().default(false)
    });

    const validatedData = announcementSchema.parse(req.body);
    
    // Check if tournament exists
    const [tournament] = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));
    
    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }
    
    const [newAnnouncement] = await db.insert(tournamentAnnouncements)
      .values({
        ...validatedData,
        tournamentId,
        createdBy: req.user.id,
        createdAt: new Date()
      })
      .returning();
    
    res.status(201).json(newAnnouncement);
  } catch (error) {
    console.error('Error creating announcement:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create announcement' });
  }
});

// Get tournament announcements
router.get('/:tournamentId/announcements', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const announcements = await db.select()
      .from(tournamentAnnouncements)
      .where(eq(tournamentAnnouncements.tournamentId, tournamentId))
      .orderBy(desc(tournamentAnnouncements.createdAt));
    
    res.json(announcements);
  } catch (error) {
    console.error('Error fetching tournament announcements:', error);
    res.status(500).json({ error: 'Failed to fetch tournament announcements' });
  }
});

// Add a rule to a tournament
router.post('/:tournamentId/rules', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const ruleSchema = z.object({
      ruleNumber: z.number().int().positive(),
      ruleText: z.string().min(1),
      category: z.enum(['general', 'scoring', 'equipment', 'safety']).default('general')
    });

    const validatedData = ruleSchema.parse(req.body);
    
    // Check if tournament exists
    const [tournament] = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));
    
    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }
    
    // Check if rule number already exists
    const [existingRule] = await db.select()
      .from(tournamentRules)
      .where(
        and(
          eq(tournamentRules.tournamentId, tournamentId),
          eq(tournamentRules.ruleNumber, validatedData.ruleNumber)
        )
      );
    
    if (existingRule) {
      return res.status(400).json({ error: 'Rule number already exists' });
    }
    
    const [newRule] = await db.insert(tournamentRules)
      .values({
        ...validatedData,
        tournamentId,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning();
    
    res.status(201).json(newRule);
  } catch (error) {
    console.error('Error creating rule:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create rule' });
  }
});

// Get tournament rules
router.get('/:tournamentId/rules', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const rules = await db.select()
      .from(tournamentRules)
      .where(eq(tournamentRules.tournamentId, tournamentId))
      .orderBy(tournamentRules.ruleNumber);
    
    res.json(rules);
  } catch (error) {
    console.error('Error fetching tournament rules:', error);
    res.status(500).json({ error: 'Failed to fetch tournament rules' });
  }
});

// Add a prize to a tournament
router.post('/:tournamentId/prizes', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const prizeSchema = z.object({
      rank: z.number().int().positive(),
      prizeDescription: z.string().min(1),
      cashValue: z.number().nonnegative().optional(),
      sponsorId: z.number().int().positive().optional(),
      prizeType: z.enum(['cash', 'product', 'trophy', 'other']).default('cash')
    });

    const validatedData = prizeSchema.parse(req.body);
    
    // Check if tournament exists
    const [tournament] = await db.select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));
    
    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }
    
    // Check if rank already exists
    const [existingPrize] = await db.select()
      .from(tournamentPrizes)
      .where(
        and(
          eq(tournamentPrizes.tournamentId, tournamentId),
          eq(tournamentPrizes.rank, validatedData.rank)
        )
      );
    
    if (existingPrize) {
      return res.status(400).json({ error: 'Prize for this rank already exists' });
    }
    
    const [newPrize] = await db.insert(tournamentPrizes)
      .values({
        ...validatedData,
        tournamentId
      })
      .returning();
    
    res.status(201).json(newPrize);
  } catch (error) {
    console.error('Error creating prize:', error);
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation error', details: error.errors });
    }
    res.status(500).json({ error: 'Failed to create prize' });
  }
});

// Get tournament prizes
router.get('/:tournamentId/prizes', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.tournamentId);
    
    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }
    
    const prizes = await db.select()
      .from(tournamentPrizes)
      .where(eq(tournamentPrizes.tournamentId, tournamentId))
      .orderBy(tournamentPrizes.rank);
    
    res.json(prizes);
  } catch (error) {
    console.error('Error fetching tournament prizes:', error);
    res.status(500).json({ error: 'Failed to fetch tournament prizes' });
  }
});

// Register for a tournament
router.post('/:id/register', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Check if tournament exists and is open for registration
    const [tournament] = await db
      .select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    const now = new Date();
    const registrationStart = new Date(tournament.registrationStartDate);
    const registrationEnd = new Date(tournament.registrationEndDate);

    if (now < registrationStart || now > registrationEnd) {
      return res.status(400).json({ error: 'Registration is not currently open' });
    }

    if (tournament.status !== 'open') {
      return res.status(400).json({ error: 'Tournament is not open for registration' });
    }

    // Check if user is already registered
    const [existingParticipant] = await db
      .select()
      .from(tournamentParticipants)
      .where(
        and(
          eq(tournamentParticipants.tournamentId, tournamentId),
          eq(tournamentParticipants.userId, userId)
        )
      );

    if (existingParticipant) {
      return res.status(400).json({ error: 'Already registered for this tournament' });
    }

    // Check participant limit
    if (tournament.maxParticipants) {
      const participantCount = await db
        .select({ count: sql<number>`count(*)` })
        .from(tournamentParticipants)
        .where(eq(tournamentParticipants.tournamentId, tournamentId));

      if (participantCount[0].count >= tournament.maxParticipants) {
        return res.status(400).json({ error: 'Tournament is full' });
      }
    }

    // Register user
    const [newParticipant] = await db
      .insert(tournamentParticipants)
      .values({
        tournamentId,
        userId,
        registrationDate: now.toISOString(),
        status: 'registered'
      })
      .returning();

    res.json(newParticipant);
  } catch (error) {
    console.error('Error registering for tournament:', error);
    res.status(500).json({ error: 'Failed to register for tournament' });
  }
});

// Check user's registration status for a tournament
router.get('/:id/my-registration', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);
    const userId = req.user?.id;

    if (!userId) {
      return res.json(null);
    }

    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    const [registration] = await db
      .select()
      .from(tournamentParticipants)
      .where(
        and(
          eq(tournamentParticipants.tournamentId, tournamentId),
          eq(tournamentParticipants.userId, userId)
        )
      );

    res.json(registration || null);
  } catch (error) {
    console.error('Error checking registration status:', error);
    res.status(500).json({ error: 'Failed to check registration status' });
  }
});

// Get tournament leaderboard
router.get('/:id/leaderboard', async (req, res) => {
  try {
    const tournamentId = parseInt(req.params.id);

    if (isNaN(tournamentId)) {
      return res.status(400).json({ error: 'Invalid tournament ID' });
    }

    // Check if tournament exists and is in progress or completed
    const [tournament] = await db
      .select()
      .from(tournaments)
      .where(eq(tournaments.id, tournamentId));

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    if (!['in-progress', 'completed'].includes(tournament.status)) {
      return res.json([]);
    }

    // Get leaderboard data from tournament_leaderboards table
    const leaderboard = await db
      .select({
        id: tournamentLeaderboards.id,
        participantId: tournamentLeaderboards.participantId,
        catchCount: tournamentLeaderboards.catchCount,
        totalWeight: tournamentLeaderboards.totalWeight,
        points: tournamentLeaderboards.points,
        position: tournamentLeaderboards.position,
        participant: {
          user: {
            username: users.username,
            avatarUrl: users.avatarUrl,
          }
        }
      })
      .from(tournamentLeaderboards)
      .leftJoin(tournamentParticipants, eq(tournamentLeaderboards.participantId, tournamentParticipants.id))
      .leftJoin(users, eq(tournamentParticipants.userId, users.id))
      .where(eq(tournamentLeaderboards.tournamentId, tournamentId))
      .orderBy(tournamentLeaderboards.position);

    res.json(leaderboard);
  } catch (error) {
    console.error('Error fetching tournament leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

export default router;