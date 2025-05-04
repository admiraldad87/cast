import express from 'express';
import multer from 'multer';
import { creekReportService } from '../services/creek-report-service';
import { bassCoinService } from '../services/bass-coin-service';
import { db } from '../db';
import { creekReports, creekReportReactions, creekReportBadges, userCreekReportBadges } from '../../db/creek-reports-schema';
import { eq, and, desc } from 'drizzle-orm';
import { z } from 'zod';
import jwt from 'jsonwebtoken';

// Custom middleware for checking authentication
const isAuthenticated = (req: any, res: any, next: any) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
};

// Custom authentication middleware
const authenticateJWT = (req: any, res: any, next: any) => {
  // Get token from Authorization header or cookie
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  
  if (token) {
    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
      req.user = decoded;
    } catch (error) {
      console.error('JWT verification error:', error);
    }
  }
  
  // Continue to next middleware even if no token or invalid token
  next();
};

const router = express.Router();

// Configure multer for memory storage (for image processing)
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// Schema for creek report submission validation
const creekReportSubmissionSchema = z.object({
  creekId: z.number(),
  waterLevel: z.enum(['very_low', 'low', 'normal', 'high', 'very_high', 'flooding']),
  waterClarity: z.enum(['crystal_clear', 'clear', 'slightly_murky', 'murky', 'very_murky', 'opaque']),
  flowRate: z.enum(['stagnant', 'very_slow', 'slow', 'moderate', 'fast', 'very_fast', 'rapid']),
  debris: z.enum(['none', 'minimal', 'moderate', 'significant', 'heavy']),
  fishActivity: z.enum(['none', 'low', 'moderate', 'high', 'jumping']).optional(),
  wildlifePresence: z.enum(['none', 'birds', 'small_mammals', 'large_mammals', 'reptiles', 'multiple']).optional(),
  pollutionObserved: z.enum(['none', 'trash', 'chemical', 'algae_bloom', 'other']).optional(),
  notes: z.string().optional(),
  locationData: z.object({
    latitude: z.string(),
    longitude: z.string(),
  }).optional(),
});

// Submit a creek report with image
router.post('/submit', 
  authenticateJWT, 
  isAuthenticated, 
  upload.single('image'), 
  async (req, res) => {
    try {
      if (!req.user || !req.user.id) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      // Validate request body
      const validationResult = creekReportSubmissionSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({ 
          error: 'Invalid request data', 
          details: validationResult.error.format() 
        });
      }
      
      // Check if image is provided
      if (!req.file) {
        return res.status(400).json({ error: 'Image is required for creek report' });
      }
      
      // Submit report
      const report = await creekReportService.submitCreekReport(
        req.user.id,
        validationResult.data,
        req.file
      );
      
      res.status(201).json(report);
    } catch (error) {
      console.error('Error submitting creek report:', error);
      res.status(500).json({ error: 'Failed to submit creek report' });
    }
});

// Get all reports for a creek with pagination
router.get('/creek/:creekId', async (req, res) => {
  try {
    const creekId = parseInt(req.params.creekId);
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 10;
    
    const reports = await creekReportService.getCreekReports(creekId, page, perPage);
    
    // Count total reports for pagination
    const [{ count }] = await db.select({ 
      count: db.fn.count()
    })
    .from(creekReports)
    .where(
      and(
        eq(creekReports.creekId, creekId),
        eq(creekReports.status, 'verified')
      )
    );
    
    res.json({
      reports,
      pagination: {
        page,
        perPage,
        totalReports: Number(count),
        totalPages: Math.ceil(Number(count) / perPage)
      }
    });
  } catch (error) {
    console.error('Error getting creek reports:', error);
    res.status(500).json({ error: 'Failed to get creek reports' });
  }
});

// Get a specific report by ID
router.get('/:reportId', async (req, res) => {
  try {
    const reportId = parseInt(req.params.reportId);
    const report = await creekReportService.getReportById(reportId);
    
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    res.json(report);
  } catch (error) {
    console.error('Error getting report:', error);
    res.status(500).json({ error: 'Failed to get report' });
  }
});

// Get all reports by a user
router.get('/user/:userId', authenticateJWT, async (req, res) => {
  try {
    // Check if user is requesting their own reports or if they are an admin
    const userId = parseInt(req.params.userId);
    if (req.user?.id !== userId && !req.user?.isAdmin) {
      return res.status(403).json({ error: 'Unauthorized to view these reports' });
    }
    
    const page = parseInt(req.query.page as string) || 1;
    const perPage = parseInt(req.query.perPage as string) || 10;
    
    const reports = await creekReportService.getUserReports(userId, page, perPage);
    
    // Count total reports for pagination
    const [{ count }] = await db.select({ 
      count: db.fn.count()
    })
    .from(creekReports)
    .where(eq(creekReports.userId, userId));
    
    res.json({
      reports,
      pagination: {
        page,
        perPage,
        totalReports: Number(count),
        totalPages: Math.ceil(Number(count) / perPage)
      }
    });
  } catch (error) {
    console.error('Error getting user reports:', error);
    res.status(500).json({ error: 'Failed to get user reports' });
  }
});

// React to a report (like, mark as helpful, etc.)
router.post('/:reportId/react', authenticateJWT, isAuthenticated, async (req, res) => {
  try {
    const reportId = parseInt(req.params.reportId);
    const userId = req.user!.id;
    
    // Validate reaction type
    const { reactionType } = req.body;
    if (!['like', 'helpful', 'accurate', 'inaccurate'].includes(reactionType)) {
      return res.status(400).json({ error: 'Invalid reaction type' });
    }
    
    // Check if report exists
    const report = await creekReportService.getReportById(reportId);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    // Check if user already reacted
    const existingReaction = await db.select()
      .from(creekReportReactions)
      .where(
        and(
          eq(creekReportReactions.reportId, reportId),
          eq(creekReportReactions.userId, userId),
          eq(creekReportReactions.reactionType, reactionType)
        )
      );
    
    if (existingReaction.length > 0) {
      // Remove reaction (toggle behavior)
      await db.delete(creekReportReactions)
        .where(eq(creekReportReactions.id, existingReaction[0].id));
        
      // Update reaction count
      await db.update(creekReports)
        .set({ reactionCount: report.reactionCount! - 1 })
        .where(eq(creekReports.id, reportId));
      
      res.json({ message: 'Reaction removed', reactionType });
    } else {
      // Add reaction
      await db.insert(creekReportReactions).values({
        reportId,
        userId,
        reactionType,
      });
      
      // Update reaction count
      await db.update(creekReports)
        .set({ reactionCount: (report.reactionCount || 0) + 1 })
        .where(eq(creekReports.id, reportId));
      
      // If reaction is 'helpful', increment helpfulCount
      if (reactionType === 'helpful') {
        await db.update(creekReports)
          .set({ helpfulCount: (report.helpfulCount || 0) + 1 })
          .where(eq(creekReports.id, reportId));
      }
      
      res.json({ message: 'Reaction added', reactionType });
    }
  } catch (error) {
    console.error('Error reacting to report:', error);
    res.status(500).json({ error: 'Failed to react to report' });
  }
});

// Check if user has reacted to a report
router.get('/:reportId/reactions', authenticateJWT, async (req, res) => {
  try {
    const reportId = parseInt(req.params.reportId);
    
    if (!req.user) {
      return res.json({ reactions: {} });
    }
    
    const userId = req.user.id;
    
    // Get all user's reactions to this report
    const userReactions = await db.select()
      .from(creekReportReactions)
      .where(
        and(
          eq(creekReportReactions.reportId, reportId),
          eq(creekReportReactions.userId, userId)
        )
      );
    
    // Format as an object of reaction types
    const reactions = userReactions.reduce((acc, reaction) => {
      acc[reaction.reactionType] = true;
      return acc;
    }, {} as Record<string, boolean>);
    
    res.json({ reactions });
  } catch (error) {
    console.error('Error getting user reactions:', error);
    res.status(500).json({ error: 'Failed to get user reactions' });
  }
});

// Get earned badges for a user
router.get('/badges/user/:userId', authenticateJWT, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    
    // Check if user is requesting their own badges or if they are an admin
    if (req.user?.id !== userId && !req.user?.isAdmin) {
      return res.status(403).json({ error: 'Unauthorized to view these badges' });
    }
    
    // Get all badges earned by user with badge details
    const userBadges = await db.select({
      id: userCreekReportBadges.id,
      userId: userCreekReportBadges.userId,
      badgeId: userCreekReportBadges.badgeId,
      awardedAt: userCreekReportBadges.awardedAt,
      bassCoinsAwarded: userCreekReportBadges.bassCoinsAwarded,
      badge: {
        id: creekReportBadges.id,
        name: creekReportBadges.name,
        description: creekReportBadges.description,
        imageUrl: creekReportBadges.imageUrl,
        requiredReports: creekReportBadges.requiredReports,
        reportType: creekReportBadges.reportType,
        bassCoinsReward: creekReportBadges.bassCoinsReward,
      }
    })
    .from(userCreekReportBadges)
    .innerJoin(creekReportBadges, eq(userCreekReportBadges.badgeId, creekReportBadges.id))
    .where(eq(userCreekReportBadges.userId, userId))
    .orderBy(desc(userCreekReportBadges.awardedAt));
    
    res.json({ badges: userBadges });
  } catch (error) {
    console.error('Error getting user badges:', error);
    res.status(500).json({ error: 'Failed to get user badges' });
  }
});

// Get available badges
router.get('/badges/available', async (req, res) => {
  try {
    const badges = await db.select()
      .from(creekReportBadges)
      .where(eq(creekReportBadges.isActive, true));
    
    res.json({ badges });
  } catch (error) {
    console.error('Error getting available badges:', error);
    res.status(500).json({ error: 'Failed to get available badges' });
  }
});

// Admin endpoints for badge management
router.post('/badges', authenticateJWT, async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Unauthorized to manage badges' });
    }
    
    const { name, description, imageUrl, requiredReports, reportType, bassCoinsReward } = req.body;
    
    // Create badge
    const [badge] = await db.insert(creekReportBadges).values({
      name,
      description,
      imageUrl,
      requiredReports,
      reportType,
      bassCoinsReward,
      isActive: true,
    }).returning();
    
    res.status(201).json(badge);
  } catch (error) {
    console.error('Error creating badge:', error);
    res.status(500).json({ error: 'Failed to create badge' });
  }
});

router.put('/badges/:badgeId', authenticateJWT, async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Unauthorized to manage badges' });
    }
    
    const badgeId = parseInt(req.params.badgeId);
    const { name, description, imageUrl, requiredReports, reportType, bassCoinsReward, isActive } = req.body;
    
    // Update badge
    const [badge] = await db.update(creekReportBadges)
      .set({
        name,
        description,
        imageUrl,
        requiredReports,
        reportType,
        bassCoinsReward,
        isActive,
      })
      .where(eq(creekReportBadges.id, badgeId))
      .returning();
    
    if (!badge) {
      return res.status(404).json({ error: 'Badge not found' });
    }
    
    res.json(badge);
  } catch (error) {
    console.error('Error updating badge:', error);
    res.status(500).json({ error: 'Failed to update badge' });
  }
});

// Admin endpoint to verify a report manually
router.post('/:reportId/verify', authenticateJWT, async (req, res) => {
  try {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Unauthorized to verify reports' });
    }
    
    const reportId = parseInt(req.params.reportId);
    
    // Get the report
    const report = await creekReportService.getReportById(reportId);
    if (!report) {
      return res.status(404).json({ error: 'Report not found' });
    }
    
    // Update report
    const { status, verifiedByAdmin } = req.body;
    
    // If verifying
    if (status === 'verified' && verifiedByAdmin) {
      // Check if user already received a reward for this creek today
      const canReceiveReward = await creekReportService.canUserReceiveRewardForCreek(
        report.userId,
        report.creekId
      );
      
      // Update report
      await db.update(creekReports)
        .set({
          status,
          verifiedByAdmin,
          verifiedByUserId: req.user.id,
          verifiedAt: new Date(),
          accuracyScore: 100, // Admin verification is considered 100% accurate
          rewardGranted: canReceiveReward,
          rewardAmount: canReceiveReward ? 15 : 0, // Fixed amount for admin verification
          rewardDate: canReceiveReward ? new Date() : null,
        })
        .where(eq(creekReports.id, reportId));
      
      // Award Bass Coins if eligible
      if (canReceiveReward) {
        await bassCoinService.awardBassCoin(
          report.userId,
          15,
          'earned',
          `Admin verified creek report for Creek #${report.creekId}`
        );
      }
    } else {
      // Just update status
      await db.update(creekReports)
        .set({
          status,
          verifiedByAdmin,
          verifiedByUserId: req.user.id,
          verifiedAt: new Date(),
        })
        .where(eq(creekReports.id, reportId));
    }
    
    res.json({ message: 'Report verification updated' });
  } catch (error) {
    console.error('Error verifying report:', error);
    res.status(500).json({ error: 'Failed to verify report' });
  }
});

// Get statistics about user's creek reports
router.get('/stats/user/:userId', authenticateJWT, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    
    // Check if user is requesting their own stats or if they are an admin
    if (req.user?.id !== userId && !req.user?.isAdmin) {
      return res.status(403).json({ error: 'Unauthorized to view these statistics' });
    }
    
    // Total reports submitted
    const [{ totalReports }] = await db.select({ 
      totalReports: db.fn.count() 
    })
    .from(creekReports)
    .where(eq(creekReports.userId, userId));
    
    // Verified reports
    const [{ verifiedReports }] = await db.select({ 
      verifiedReports: db.fn.count() 
    })
    .from(creekReports)
    .where(
      and(
        eq(creekReports.userId, userId),
        eq(creekReports.status, 'verified')
      )
    );
    
    // Total Bass Coins earned from creek reports
    const [{ totalBassCoins }] = await db.select({ 
      totalBassCoins: db.sql`COALESCE(SUM(${creekReports.rewardAmount}), 0)` 
    })
    .from(creekReports)
    .where(
      and(
        eq(creekReports.userId, userId),
        eq(creekReports.rewardGranted, true)
      )
    );
    
    // Number of badges earned
    const [{ totalBadges }] = await db.select({ 
      totalBadges: db.fn.count() 
    })
    .from(userCreekReportBadges)
    .where(eq(userCreekReportBadges.userId, userId));
    
    // Average accuracy score
    const [{ averageAccuracy }] = await db.select({ 
      averageAccuracy: db.sql`COALESCE(AVG(${creekReports.accuracyScore}), 0)` 
    })
    .from(creekReports)
    .where(
      and(
        eq(creekReports.userId, userId),
        eq(creekReports.status, 'verified')
      )
    );
    
    // Response
    res.json({
      totalReports: Number(totalReports),
      verifiedReports: Number(verifiedReports),
      verificationRate: Number(totalReports) > 0 ? (Number(verifiedReports) / Number(totalReports)) * 100 : 0,
      totalBassCoins: Number(totalBassCoins),
      totalBadges: Number(totalBadges),
      averageAccuracy: Number(averageAccuracy),
    });
  } catch (error) {
    console.error('Error getting user creek report statistics:', error);
    res.status(500).json({ error: 'Failed to get statistics' });
  }
});

export default router;