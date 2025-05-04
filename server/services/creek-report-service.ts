import { db } from '../db';
import { 
  creekReports, creekReportReactions, userCreekReportBadges, creekReportBadges,
  type CreekReport, type InsertCreekReport
} from '../../db/creek-reports-schema';
import { eq, and, count, gt, sql, desc } from 'drizzle-orm';
import { webSocketService } from './websocket-service';
import { notificationService } from './notification-service';
import { bassCoinsService } from './bass-coin-service';
import { weatherService } from './weather-service';
import { creeks } from '../../db/schema';

/**
 * Service for handling creek reports and badge management
 */
export class CreekReportService {
  private websocketService: any; // Using any type to resolve type issues
  private notificationService: any; // Using any type to resolve type issues
  private bassCoinsService: any; // Using any type to resolve type issues
  private weatherService: any; // Using any type to resolve type issues
  
  constructor() {
    this.websocketService = webSocketService;
    this.notificationService = notificationService;
    this.bassCoinsService = bassCoinsService;
    this.weatherService = weatherService;
  }
  
  /**
   * Submit a new creek report
   */
  async submitReport(reportData: Omit<InsertCreekReport, 'id' | 'createdAt' | 'updatedAt' | 'status'>): Promise<CreekReport> {
    // Check if user has already submitted a report for this creek today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const existingReports = await db.select()
      .from(creekReports)
      .where(
        and(
          eq(creekReports.userId, reportData.userId),
          eq(creekReports.creekId, reportData.creekId),
          sql`DATE(${creekReports.createdAt}) = CURRENT_DATE`
        )
      );
    
    if (existingReports.length > 0) {
      throw new Error('You have already submitted a report for this creek today');
    }
    
    // Get weather data for verification if location data is provided
    let weatherData = null;
    if (reportData.locationData && reportData.locationData.latitude && reportData.locationData.longitude) {
      try {
        weatherData = await this.weatherService.getWeatherData(
          reportData.locationData.latitude, 
          reportData.locationData.longitude
        );
      } catch (error) {
        console.error('Error fetching weather data:', error);
        // Continue without weather data
      }
    }
    
    // Create the report record
    const [report] = await db.insert(creekReports)
      .values({
        ...reportData,
        status: 'pending',
        verificationDetails: weatherData ? { weatherData } : {},
        reactionCount: 0,
        helpfulCount: 0
      })
      .returning();
    
    // Track progress for badges
    await this.checkTotalBadgeProgress(reportData.userId);
    
    // Notify admins about new report
    // Using sendNotification instead of sendAdminNotification which doesn't exist
    this.notificationService.sendNotification(
      1, // Admin user ID (assuming admin has ID 1)
      'new_creek_report',
      `New creek report submitted for review`,
      {
        reportId: report.id,
        creekId: report.creekId,
        userId: report.userId
      }
    );
    
    return report;
  }
  
  /**
   * Update reaction counts for a report
   */
  async updateReactionCounts(reportId: number): Promise<void> {
    // Count total reactions
    const totalReactionResult = await db.select({
      count: count()
    })
    .from(creekReportReactions)
    .where(eq(creekReportReactions.reportId, reportId));
    
    const totalReactions = Number(totalReactionResult[0]?.count || 0);
    
    // Count helpful reactions
    const helpfulReactionResult = await db.select({
      count: count()
    })
    .from(creekReportReactions)
    .where(
      and(
        eq(creekReportReactions.reportId, reportId),
        eq(creekReportReactions.reactionType, 'helpful')
      )
    );
    
    const helpfulReactions = Number(helpfulReactionResult[0]?.count || 0);
    
    // Update the report
    await db.update(creekReports)
      .set({
        reactionCount: totalReactions,
        helpfulCount: helpfulReactions
      })
      .where(eq(creekReports.id, reportId));
  }
  
  /**
   * Check and award total report badges if eligible
   */
  async checkTotalBadgeProgress(userId: number): Promise<void> {
    // Count total reports by user
    const reportCountResult = await db.select({
      count: count()
    })
    .from(creekReports)
    .where(eq(creekReports.userId, userId));
    
    const totalReports = Number(reportCountResult[0]?.count || 0);
    
    // Get badges for total reports that the user doesn't have yet
    const eligibleBadges = await db.select()
      .from(creekReportBadges)
      .where(
        and(
          eq(creekReportBadges.reportType, 'total'),
          eq(creekReportBadges.isActive, true)
        )
      )
      .orderBy(creekReportBadges.requiredReports);
    
    // Get user's existing badges
    const userBadgeIds = await db.select({
      badgeId: userCreekReportBadges.badgeId
    })
    .from(userCreekReportBadges)
    .where(eq(userCreekReportBadges.userId, userId));
    
    const userBadgeIdSet = new Set(userBadgeIds.map(b => b.badgeId));
    
    // Award any eligible badges the user doesn't already have
    for (const badge of eligibleBadges) {
      if (
        totalReports >= (badge.requiredReports || 0) && 
        !userBadgeIdSet.has(badge.id)
      ) {
        await this.awardBadge(userId, badge.id);
      }
    }
  }
  
  /**
   * Check and award verified report badges if eligible
   */
  async checkVerifiedBadgeProgress(userId: number): Promise<void> {
    // Count verified reports by user
    const verifiedCountResult = await db.select({
      count: count()
    })
    .from(creekReports)
    .where(
      and(
        eq(creekReports.userId, userId),
        eq(creekReports.status, 'verified')
      )
    );
    
    const verifiedReports = Number(verifiedCountResult[0]?.count || 0);
    
    // Get badges for verified reports that the user doesn't have yet
    const eligibleBadges = await db.select()
      .from(creekReportBadges)
      .where(
        and(
          eq(creekReportBadges.reportType, 'verified'),
          eq(creekReportBadges.isActive, true)
        )
      )
      .orderBy(creekReportBadges.requiredReports);
    
    // Get user's existing badges
    const userBadgeIds = await db.select({
      badgeId: userCreekReportBadges.badgeId
    })
    .from(userCreekReportBadges)
    .where(eq(userCreekReportBadges.userId, userId));
    
    const userBadgeIdSet = new Set(userBadgeIds.map(b => b.badgeId));
    
    // Award any eligible badges the user doesn't already have
    for (const badge of eligibleBadges) {
      if (
        verifiedReports >= (badge.requiredReports || 0) && 
        !userBadgeIdSet.has(badge.id)
      ) {
        await this.awardBadge(userId, badge.id);
      }
    }
  }
  
  /**
   * Check and award helpful report badges if eligible
   */
  async checkHelpfulBadgeProgress(userId: number): Promise<void> {
    // Get all user reports with helpful reaction counts
    const reportsCounts = await db.select({
      id: creekReports.id,
      helpfulCount: creekReports.helpfulCount
    })
    .from(creekReports)
    .where(eq(creekReports.userId, userId));
    
    // Count reports with at least one helpful reaction
    const helpfulReportsCount = reportsCounts.filter(report => report.helpfulCount > 0).length;
    
    // Get badges for helpful reports that the user doesn't have yet
    const eligibleBadges = await db.select()
      .from(creekReportBadges)
      .where(
        and(
          eq(creekReportBadges.reportType, 'helpful'),
          eq(creekReportBadges.isActive, true)
        )
      )
      .orderBy(creekReportBadges.requiredReports);
    
    // Get user's existing badges
    const userBadgeIds = await db.select({
      badgeId: userCreekReportBadges.badgeId
    })
    .from(userCreekReportBadges)
    .where(eq(userCreekReportBadges.userId, userId));
    
    const userBadgeIdSet = new Set(userBadgeIds.map(b => b.badgeId));
    
    // Award any eligible badges the user doesn't already have
    for (const badge of eligibleBadges) {
      if (
        helpfulReportsCount >= (badge.requiredReports || 0) && 
        !userBadgeIdSet.has(badge.id)
      ) {
        await this.awardBadge(userId, badge.id);
      }
    }
  }
  
  /**
   * Award a badge to a user
   */
  async awardBadge(userId: number, badgeId: number): Promise<void> {
    // Get badge details
    const [badge] = await db.select()
      .from(creekReportBadges)
      .where(eq(creekReportBadges.id, badgeId));
    
    if (!badge) {
      throw new Error(`Badge with ID ${badgeId} not found`);
    }
    
    // Create user badge record
    await db.insert(userCreekReportBadges)
      .values({
        userId,
        badgeId,
        bassCoinsAwarded: badge.bassCoinsReward || 0
      });
    
    // Award Bass Coins reward if applicable
    if (badge.bassCoinsReward > 0) {
      await this.bassCoinsService.awardCoins({
        userId,
        amount: badge.bassCoinsReward.toString(),
        description: `Reward for earning the "${badge.name}" badge`,
        type: 'earned'
      });
    }
    
    // Send notification to user
    this.notificationService.sendNotification(
      userId, 
      'badge_earned',
      `You've earned the "${badge.name}" badge!`,
      {
        badgeId,
        badgeName: badge.name,
        badgeDescription: badge.description,
        badgeImageUrl: badge.imageUrl,
        bassCoinsAwarded: badge.bassCoinsReward
      }
    );
    
    // Send websocket notification
    this.websocketService.sendToUser(userId, {
      type: 'badge_earned',
      badgeId,
      badgeName: badge.name,
      badgeImageUrl: badge.imageUrl,
      bassCoinsAwarded: badge.bassCoinsReward
    });
  }
  
  /**
   * Get user's progress toward badges
   */
  async getUserBadgeProgress(userId: number): Promise<any> {
    // Get counts for different report types
    const totalReportsCountResult = await db.select({
      count: count()
    })
    .from(creekReports)
    .where(eq(creekReports.userId, userId));
    
    const verifiedReportsCountResult = await db.select({
      count: count()
    })
    .from(creekReports)
    .where(
      and(
        eq(creekReports.userId, userId),
        eq(creekReports.status, 'verified')
      )
    );
    
    // Count reports with at least one helpful reaction
    const helpfulReportsCountResult = await db.select({
      count: count()
    })
    .from(creekReports)
    .where(
      and(
        eq(creekReports.userId, userId),
        gt(creekReports.helpfulCount, 0)
      )
    );
    
    // Get counts
    const totalReports = Number(totalReportsCountResult[0]?.count || 0);
    const verifiedReports = Number(verifiedReportsCountResult[0]?.count || 0);
    const helpfulReports = Number(helpfulReportsCountResult[0]?.count || 0);
    
    // Get all badges grouped by type
    const badges = await db.select()
      .from(creekReportBadges)
      .where(eq(creekReportBadges.isActive, true))
      .orderBy(creekReportBadges.requiredReports);
    
    // Get user's earned badges
    const userBadges = await db.select()
      .from(userCreekReportBadges)
      .where(eq(userCreekReportBadges.userId, userId));
    
    const userBadgeIdSet = new Set(userBadges.map(b => b.badgeId));
    
    // Group badges by type and add user progress
    const groupedBadges = {
      total: badges
        .filter(b => b.reportType === 'total')
        .map(b => ({
          ...b,
          earned: userBadgeIdSet.has(b.id),
          progress: Math.min(totalReports, b.requiredReports || 0),
          requiredReports: b.requiredReports || 0
        })),
      verified: badges
        .filter(b => b.reportType === 'verified')
        .map(b => ({
          ...b,
          earned: userBadgeIdSet.has(b.id),
          progress: Math.min(verifiedReports, b.requiredReports || 0),
          requiredReports: b.requiredReports || 0
        })),
      helpful: badges
        .filter(b => b.reportType === 'helpful')
        .map(b => ({
          ...b,
          earned: userBadgeIdSet.has(b.id),
          progress: Math.min(helpfulReports, b.requiredReports || 0),
          requiredReports: b.requiredReports || 0
        }))
    };
    
    // Calculate summary stats
    const totalBadgesEarned = userBadges.length;
    const totalBadgesAvailable = badges.length;
    const completionPercentage = totalBadgesAvailable > 0 
      ? Math.round((totalBadgesEarned / totalBadgesAvailable) * 100) 
      : 0;
    
    // Get recently verified reports
    const recentReports = await db.select({
      id: creekReports.id,
      creekId: creekReports.creekId,
      createdAt: creekReports.createdAt,
      status: creekReports.status,
      imageUrl: creekReports.imageUrl,
      waterLevel: creekReports.waterLevel,
      creekName: creeks.name
    })
    .from(creekReports)
    .innerJoin(creeks, eq(creekReports.creekId, creeks.id))
    .where(eq(creekReports.userId, userId))
    .orderBy(desc(creekReports.createdAt))
    .limit(5);
    
    return {
      stats: {
        totalReports,
        verifiedReports,
        helpfulReports,
        totalBadgesEarned,
        totalBadgesAvailable,
        completionPercentage
      },
      badges: groupedBadges,
      recentReports
    };
  }
  
  /**
   * Get recent verified reports for display
   */
  async getRecentVerifiedReports(limit: number = 5): Promise<any[]> {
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
    
    return reports;
  }
}

// Create a singleton instance
export const creekReportService = new CreekReportService();