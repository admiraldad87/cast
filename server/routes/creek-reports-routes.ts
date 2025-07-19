import { Router } from 'express';
import { db } from '../db';
import { 
  creekReports, creekReportReactions, userCreekReportBadges, creekReportBadges,
  selectCreekReportSchema, insertCreekReportSchema
} from '../../db/creek-reports-schema';
// Use Express authenticated session checks instead of middleware
// JWT authentication is handled by the main auth system
import { eq, and, desc } from 'drizzle-orm';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import { creeks } from '../../db/schema';
import { creekReportService } from '../services/creek-report-service';
import { bassCoinsService } from '../services/bass-coin-service';
import { NotificationService } from '../services/notification-service';
import { users } from '../../shared/schema';

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'creek-reports');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueFilename = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueFilename);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('Only image files (jpeg, jpg, png, webp) are allowed'));
  }
});

// Helper function to send admin notifications
async function sendAdminNotification(report: any, creekName: string, isAuthenticated: boolean) {
  const notificationService = new NotificationService();
  
  // Find all admin users
  const adminUsers = await db.select()
    .from(users)
    .where(eq(users.isAdmin, true));
  
  const reportType = isAuthenticated ? 'authenticated' : 'anonymous';
  const message = `New ${reportType} creek report submitted for ${creekName}. Report ID: ${report.id}`;
  
  // Send notifications to all admins
  for (const admin of adminUsers) {
    await notificationService.sendNotification(
      admin.id,
      'new_creek_report',
      message,
      {
        reportId: report.id,
        creekName,
        isAnonymous: !isAuthenticated,
        userId: report.userId
      }
    );
  }
}

// Using singleton service instances imported at the top of the file

export function registerCreekReportsRoutes(router: Router) {
  // Get all creek reports with pagination
  router.get('/api/creek-reports', async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const offset = (page - 1) * limit;
      
      const reports = await db.select()
        .from(creekReports)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(creekReports.createdAt));
      
      const totalCount = await db
        .select({ count: db.fn.count() })
        .from(creekReports);
      
      res.status(200).json({
        data: reports,
        pagination: {
          page,
          limit,
          totalItems: Number(totalCount[0].count),
          totalPages: Math.ceil(Number(totalCount[0].count) / limit)
        }
      });
    } catch (error) {
      console.error('Error fetching creek reports:', error);
      res.status(500).json({ error: 'Failed to fetch creek reports' });
    }
  });
  
  // Get reports for a specific creek
  router.get('/api/creek-reports/creek/:creekId', async (req, res) => {
    try {
      const creekId = parseInt(req.params.creekId);
      if (isNaN(creekId)) {
        return res.status(400).json({ error: 'Invalid creek ID' });
      }
      
      const reports = await db.select()
        .from(creekReports)
        .where(eq(creekReports.creekId, creekId))
        .orderBy(desc(creekReports.createdAt));
      
      res.status(200).json(reports);
    } catch (error) {
      console.error('Error fetching creek reports:', error);
      res.status(500).json({ error: 'Failed to fetch creek reports' });
    }
  });
  
  // Get reports submitted by a specific user
  router.get('/api/creek-reports/user/:userId', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }
      
      const reports = await db.select()
        .from(creekReports)
        .where(eq(creekReports.userId, userId))
        .orderBy(desc(creekReports.createdAt));
      
      res.status(200).json(reports);
    } catch (error) {
      console.error('Error fetching user creek reports:', error);
      res.status(500).json({ error: 'Failed to fetch user creek reports' });
    }
  });
  
  // Get a specific report by ID
  router.get('/api/creek-reports/:reportId', async (req, res) => {
    try {
      const reportId = parseInt(req.params.reportId);
      if (isNaN(reportId)) {
        return res.status(400).json({ error: 'Invalid report ID' });
      }
      
      const [report] = await db.select()
        .from(creekReports)
        .where(eq(creekReports.id, reportId));
      
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      
      // Get creek details
      const [creek] = await db.select()
        .from(creeks)
        .where(eq(creeks.id, report.creekId));
      
      // Get reactions count
      const reactionCounts = await db
        .select({
          reactionType: creekReportReactions.reactionType,
          count: db.fn.count()
        })
        .from(creekReportReactions)
        .where(eq(creekReportReactions.reportId, reportId))
        .groupBy(creekReportReactions.reactionType);
      
      res.status(200).json({
        ...report,
        creek,
        reactions: reactionCounts
      });
    } catch (error) {
      console.error('Error fetching creek report:', error);
      res.status(500).json({ error: 'Failed to fetch creek report' });
    }
  });
  
  // Submit a new creek report (allows anonymous submission)
  router.post(
    '/api/creek-reports',
    upload.single('image'),
    async (req, res) => {
      try {
        // Allow both authenticated and anonymous submissions
        const isAuthenticated = req.user && req.user.id > 0;
        
        if (!req.file) {
          return res.status(400).json({ error: 'Image is required' });
        }
        
        const imageUrl = `/uploads/creek-reports/${req.file.filename}`;
        
        // Parse and validate request body
        const creekId = parseInt(req.body.creekId);
        if (isNaN(creekId)) {
          return res.status(400).json({ error: 'Invalid creek ID' });
        }
        
        // Check if the creek exists
        const [creek] = await db.select().from(creeks).where(eq(creeks.id, creekId));
        if (!creek) {
          return res.status(404).json({ error: 'Creek not found' });
        }
        
        // Prepare report data (anonymous if not authenticated)
        const reportData = {
          userId: isAuthenticated ? req.user.id : null, // null for anonymous reports
          creekId,
          imageUrl,
          waterLevel: req.body.waterLevel,
          waterClarity: req.body.waterClarity,
          flowRate: req.body.flowRate,
          debris: req.body.debris,
          fishActivity: req.body.fishActivity || null,
          wildlifePresence: req.body.wildlifePresence || null,
          pollutionObserved: req.body.pollutionObserved || null,
          notes: req.body.notes || null,
          locationData: req.body.locationData ? JSON.parse(req.body.locationData) : null,
          status: 'pending', // All reports start as pending for admin approval
          isAnonymous: !isAuthenticated
        };
        
        // Submit report using service (handle verification, rewards, etc.)
        const result = await creekReportService.submitReport(reportData);
        
        // Send notification to admins about new creek report
        try {
          await sendAdminNotification(result, creek.name, isAuthenticated);
        } catch (notificationError) {
          console.error('Error sending admin notification:', notificationError);
          // Don't fail the request if notification fails
        }
        
        res.status(201).json(result);
      } catch (error) {
        console.error('Error submitting creek report:', error);
        res.status(500).json({ error: 'Failed to submit creek report' });
      }
    }
  );
  
  // React to a creek report (like, mark as helpful, etc.)
  router.post('/api/creek-reports/:reportId/react', async (req, res) => {
    try {
      if (!req.user || req.user.id <= 0) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      
      const reportId = parseInt(req.params.reportId);
      if (isNaN(reportId)) {
        return res.status(400).json({ error: 'Invalid report ID' });
      }
      
      const { reactionType } = req.body;
      if (!reactionType) {
        return res.status(400).json({ error: 'Reaction type is required' });
      }
      
      // Check if the report exists
      const [report] = await db.select()
        .from(creekReports)
        .where(eq(creekReports.id, reportId));
      
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      
      // Check if user already reacted with this type
      const [existingReaction] = await db.select()
        .from(creekReportReactions)
        .where(
          and(
            eq(creekReportReactions.reportId, reportId),
            eq(creekReportReactions.userId, req.user.id),
            eq(creekReportReactions.reactionType, reactionType)
          )
        );
      
      if (existingReaction) {
        // Remove the reaction (toggle)
        await db.delete(creekReportReactions)
          .where(eq(creekReportReactions.id, existingReaction.id));
        
        // Update reaction and helpful counts
        await creekReportService.updateReactionCounts(reportId);
        
        return res.status(200).json({ message: 'Reaction removed', reaction: null });
      }
      
      // Add new reaction
      const newReaction = await db.insert(creekReportReactions)
        .values({
          reportId,
          userId: req.user.id,
          reactionType
        })
        .returning();
      
      // Update reaction and helpful counts
      await creekReportService.updateReactionCounts(reportId);
      
      // Check if this is a "helpful" reaction and process badge progress
      if (reactionType === 'helpful') {
        await creekReportService.checkHelpfulBadgeProgress(report.userId);
      }
      
      res.status(201).json({ message: 'Reaction added', reaction: newReaction[0] });
    } catch (error) {
      console.error('Error reacting to creek report:', error);
      res.status(500).json({ error: 'Failed to react to creek report' });
    }
  });
  
  // Admin routes for managing reports
  
  // Admin endpoint to get pending creek reports for approval
  router.get('/api/admin/creek-reports/pending', async (req, res) => {
    try {
      if (!req.user || !req.user.isAdmin) {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const pendingReports = await db.execute(`
        SELECT 
          cr.*,
          c.name as creek_name,
          co.state_code,
          u.username,
          u.email,
          u.avatar_url
        FROM creek_reports cr
        LEFT JOIN creeks c ON cr.creek_id = c.id
        LEFT JOIN counties co ON c.county_id = co.id
        LEFT JOIN users u ON cr.user_id = u.id
        WHERE cr.status = 'pending'
        ORDER BY cr.created_at DESC
      `);

      res.json(pendingReports.rows);
    } catch (error) {
      console.error('Error fetching pending creek reports:', error);
      res.status(500).json({ error: 'Failed to fetch pending reports' });
    }
  });

  // Admin endpoint to approve a creek report
  router.post('/api/admin/creek-reports/:reportId/approve', async (req, res) => {
    try {
      if (!req.user || !req.user.isAdmin) {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const reportId = parseInt(req.params.reportId);
      if (isNaN(reportId)) {
        return res.status(400).json({ error: 'Invalid report ID' });
      }

      // Update report status to verified (matching our enum)
      await db.execute(`
        UPDATE creek_reports 
        SET status = 'verified', updated_at = NOW()
        WHERE id = ${reportId}
      `);

      // Get the report details for notifications
      const reportResult = await db.execute(`
        SELECT cr.*, c.name as creek_name, u.username, u.email
        FROM creek_reports cr
        LEFT JOIN creeks c ON cr.creek_id = c.id
        LEFT JOIN users u ON cr.user_id = u.id
        WHERE cr.id = ${reportId}
      `);

      const report = reportResult.rows[0];
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }

      // Send notification to user if not anonymous
      if (report.user_id) {
        const notificationService = new NotificationService();
        await notificationService.sendNotification(
          report.user_id,
          'creek_report_approved',
          `Your creek report for ${report.creek_name} has been approved!`,
          { reportId: reportId, creekName: report.creek_name }
        );
      }

      res.json({ success: true, message: 'Creek report approved successfully' });
    } catch (error) {
      console.error('Error approving creek report:', error);
      res.status(500).json({ error: 'Failed to approve report' });
    }
  });
  
  // Verify a report (admin only)
  router.post('/api/admin/creek-reports/:reportId/verify', (req, res, next) => {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }
    next();
  }, async (req, res) => {
    try {
      
      const reportId = parseInt(req.params.reportId);
      if (isNaN(reportId)) {
        return res.status(400).json({ error: 'Invalid report ID' });
      }
      
      const { accuracyScore } = req.body;
      if (typeof accuracyScore !== 'number' || accuracyScore < 0 || accuracyScore > 100) {
        return res.status(400).json({ error: 'Valid accuracy score (0-100) is required' });
      }
      
      // Check if the report exists and is in pending state
      const [report] = await db.select()
        .from(creekReports)
        .where(eq(creekReports.id, reportId));
      
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      
      if (report.status !== 'pending') {
        return res.status(400).json({ error: `Report is already in ${report.status} state` });
      }
      
      // Verify the report
      await db.update(creekReports)
        .set({
          status: 'verified',
          accuracyScore,
          verificationDetails: {
            verifiedByAdmin: req.user.id,
            verifiedAt: new Date().toISOString(),
            notes: req.body.notes || null
          }
        })
        .where(eq(creekReports.id, reportId));
      
      // Process reward if accurate enough (score >= 70)
      if (accuracyScore >= 70) {
        // Check if reward has already been granted
        if (!report.rewardGranted) {
          const rewardAmount = 10; // Default reward amount
          
          // Grant Bass Coins reward
          await bassCoinsService.awardCoins({
            userId: report.userId,
            amount: rewardAmount.toString(),
            description: `Reward for accurate creek report #${reportId}`,
            type: 'earned'
          });
          
          // Update report to mark reward as granted
          await db.update(creekReports)
            .set({
              rewardGranted: true,
              rewardAmount: rewardAmount,
              rewardDate: new Date()
            })
            .where(eq(creekReports.id, reportId));
          
          // Check if user earned verified report badges
          await creekReportService.checkVerifiedBadgeProgress(report.userId);
        }
      }
      
      res.status(200).json({ message: 'Report verified successfully' });
    } catch (error) {
      console.error('Error verifying creek report:', error);
      res.status(500).json({ error: 'Failed to verify creek report' });
    }
  });
  
  // Reject a report (admin only)
  router.post('/api/admin/creek-reports/:reportId/reject', (req, res, next) => {
    if (!req.user?.isAdmin) {
      return res.status(403).json({ error: 'Forbidden: Admin access required' });
    }
    next();
  }, async (req, res) => {
    try {
      
      const reportId = parseInt(req.params.reportId);
      if (isNaN(reportId)) {
        return res.status(400).json({ error: 'Invalid report ID' });
      }
      
      // Check if the report exists and is in pending state
      const [report] = await db.select()
        .from(creekReports)
        .where(eq(creekReports.id, reportId));
      
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      
      if (report.status !== 'pending') {
        return res.status(400).json({ error: `Report is already in ${report.status} state` });
      }
      
      // Reject the report
      await db.update(creekReports)
        .set({
          status: 'rejected',
          verificationDetails: {
            verifiedByAdmin: req.user.id,
            verifiedAt: new Date().toISOString(),
            notes: req.body.notes || null
          }
        })
        .where(eq(creekReports.id, reportId));
      
      res.status(200).json({ message: 'Report rejected successfully' });
    } catch (error) {
      console.error('Error rejecting creek report:', error);
      res.status(500).json({ error: 'Failed to reject creek report' });
    }
  });
  
  // Get user badges
  router.get('/creek-reports/user/:userId/badges', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }
      
      // Get user badges with badge details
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
          reportType: creekReportBadges.reportType,
          requiredReports: creekReportBadges.requiredReports,
          bassCoinsReward: creekReportBadges.bassCoinsReward
        }
      })
      .from(userCreekReportBadges)
      .innerJoin(
        creekReportBadges,
        eq(userCreekReportBadges.badgeId, creekReportBadges.id)
      )
      .where(eq(userCreekReportBadges.userId, userId))
      .orderBy(userCreekReportBadges.awardedAt);
      
      res.status(200).json(userBadges);
    } catch (error) {
      console.error('Error fetching user badges:', error);
      res.status(500).json({ error: 'Failed to fetch user badges' });
    }
  });
  
  // Get all badges (available and earned)
  router.get('/creek-reports/badges', async (req, res) => {
    try {
      // Get all active badges
      const badges = await db.select()
        .from(creekReportBadges)
        .where(eq(creekReportBadges.isActive, true));
      
      // If user is authenticated, get their earned badges
      let earnedBadges = [];
      if (req.user) {
        earnedBadges = await db.select({
          badgeId: userCreekReportBadges.badgeId,
          awardedAt: userCreekReportBadges.awardedAt
        })
        .from(userCreekReportBadges)
        .where(eq(userCreekReportBadges.userId, req.user.id));
      }
      
      // Maps badges with earned status
      const badgesWithStatus = badges.map(badge => {
        const earned = earnedBadges.find(eb => eb.badgeId === badge.id);
        return {
          ...badge,
          earned: !!earned,
          awardedAt: earned ? earned.awardedAt : null
        };
      });
      
      // Group badges by type
      const groupedBadges = {
        total: badgesWithStatus.filter(b => b.reportType === 'total'),
        verified: badgesWithStatus.filter(b => b.reportType === 'verified'),
        helpful: badgesWithStatus.filter(b => b.reportType === 'helpful')
      };
      
      res.status(200).json(groupedBadges);
    } catch (error) {
      console.error('Error fetching badges:', error);
      res.status(500).json({ error: 'Failed to fetch badges' });
    }
  });
  
  // Get user progress toward badges
  router.get('/creek-reports/user/:userId/progress', async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      if (isNaN(userId)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }
      
      // Check authorization - user can only see their own progress
      if (req.user?.id !== userId && !req.user?.isAdmin) {
        return res.status(403).json({ error: 'Forbidden: Can only access your own progress' });
      }
      
      // Get user progress information
      const progress = await creekReportService.getUserBadgeProgress(userId);
      
      res.status(200).json(progress);
    } catch (error) {
      console.error('Error fetching user progress:', error);
      res.status(500).json({ error: 'Failed to fetch user progress' });
    }
  });
  
  // Get recent verified reports for home page
  router.get('/creek-reports/recent-verified', async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 5;
      
      const reports = await db.select({
        id: creekReports.id,
        creekId: creekReports.creekId,
        userId: creekReports.userId,
        createdAt: creekReports.createdAt,
        imageUrl: creekReports.imageUrl,
        waterLevel: creekReports.waterLevel,
        waterClarity: creekReports.waterClarity,
        flowRate: creekReports.flowRate,
        helpfulCount: creekReports.helpfulCount,
        creekName: creeks.name,
        creekState: creeks.state
      })
      .from(creekReports)
      .innerJoin(creeks, eq(creekReports.creekId, creeks.id))
      .where(eq(creekReports.status, 'verified'))
      .orderBy(desc(creekReports.createdAt))
      .limit(limit);
      
      res.status(200).json(reports);
    } catch (error) {
      console.error('Error fetching recent verified reports:', error);
      res.status(500).json({ error: 'Failed to fetch recent verified reports' });
    }
  });
  
  return router;
}