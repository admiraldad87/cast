/**
 * Creek Report Service
 * 
 * This service manages creek condition reports submitted by users, including:
 * - Validating reports against weather data
 * - Processing image uploads
 * - Awarding Bass Coins for accurate reports
 * - Managing badges for report milestones
 */

import { db } from '../db';
import { bassCoinService } from './bass-coin-service';
import { weatherService } from './weather-service';
import { creekReports, creekReportBadges, userCreekReportBadges } from '../../db/creek-reports-schema';
import { creeks } from '@db/schema';
import { eq, and, desc, gte, lt, sql } from 'drizzle-orm';
import path from 'path';
import fs from 'fs/promises';
import sharp from 'sharp';
import { format } from 'date-fns';

// Maximum time between reports (24 hours) to prevent reward farming
const REPORT_COOLDOWN_HOURS = 24;

export class CreekReportService {
  /**
   * Submit a creek report with image
   */
  async submitCreekReport(
    userId: number,
    reportData: {
      creekId: number;
      waterLevel: string;
      waterClarity: string;
      flowRate: string;
      debris: string;
      fishActivity?: string;
      wildlifePresence?: string;
      pollutionObserved?: string;
      notes?: string;
      locationData?: {
        latitude: string;
        longitude: string;
      };
    },
    imageFile: Express.Multer.File
  ) {
    try {
      // Get location data for verification
      const locationData = reportData.locationData || {};
      let latitude = locationData.latitude;
      let longitude = locationData.longitude;
      
      // If no location provided, try to get it from creek data
      if (!latitude || !longitude) {
        const creek = await db.select({
          latitude: creeks.latitude,
          longitude: creeks.longitude
        })
        .from(creeks)
        .where(eq(creeks.id, reportData.creekId))
        .limit(1);
        
        if (creek.length > 0) {
          latitude = creek[0].latitude?.toString() || '';
          longitude = creek[0].longitude?.toString() || '';
        }
      }
      
      // Process and store the image
      const imageUrl = await this.processReportImage(imageFile);
      
      // Verify report with weather data if location is available
      let verificationResult = {
        isConsistent: true,
        accuracyScore: 95,
        verificationDetails: { message: 'No location data for verification' }
      };
      
      if (latitude && longitude) {
        verificationResult = await weatherService.verifyCreeConditions(
          latitude,
          longitude,
          {
            waterLevel: reportData.waterLevel,
            waterClarity: reportData.waterClarity,
            flowRate: reportData.flowRate,
            debris: reportData.debris
          }
        );
      }
      
      // Check if user can receive reward for this creek today
      const canReceiveReward = await this.canUserReceiveRewardForCreek(userId, reportData.creekId);
      
      // Default reward amount, adjustable based on accuracy or special conditions
      const rewardAmount = canReceiveReward ? 10 : 0;
      
      // Insert report into database
      const [report] = await db.insert(creekReports).values({
        userId,
        creekId: reportData.creekId,
        imageUrl,
        waterLevel: reportData.waterLevel,
        waterClarity: reportData.waterClarity,
        flowRate: reportData.flowRate,
        debris: reportData.debris,
        fishActivity: reportData.fishActivity,
        wildlifePresence: reportData.wildlifePresence,
        pollutionObserved: reportData.pollutionObserved,
        notes: reportData.notes,
        locationData: { latitude, longitude },
        status: verificationResult.isConsistent ? 'verified' : 'pending',
        accuracyScore: verificationResult.accuracyScore,
        verificationDetails: verificationResult.verificationDetails,
        rewardGranted: canReceiveReward,
        rewardAmount: rewardAmount,
        rewardDate: canReceiveReward ? new Date() : null,
        createdAt: new Date(),
        updatedAt: new Date(),
        reactionCount: 0,
        helpfulCount: 0
      }).returning();
      
      // Award Bass Coins if eligible
      if (canReceiveReward && verificationResult.isConsistent) {
        await bassCoinService.awardBassCoin(
          userId, 
          rewardAmount, 
          'earned', 
          `Creek report for ${reportData.creekId}`
        );
        
        // Check for badge awards
        await this.checkForBadgeAwards(userId);
      }
      
      return report;
    } catch (error) {
      console.error('Error submitting creek report:', error);
      throw error;
    }
  }
  
  /**
   * Process and store a creek report image
   */
  private async processReportImage(imageFile: Express.Multer.File): Promise<string> {
    try {
      // Create directory if it doesn't exist
      const uploadDir = 'uploads/creek-reports';
      await fs.mkdir(uploadDir, { recursive: true });
      
      // Generate a unique filename
      const timestamp = format(new Date(), 'yyyyMMdd-HHmmss');
      const randomString = Math.random().toString(36).substring(2, 8);
      const filename = `creek-report-${timestamp}-${randomString}.webp`;
      const outputPath = path.join(uploadDir, filename);
      
      // Process image with sharp for optimization
      await sharp(imageFile.buffer)
        .resize(1200, 1200, { 
          fit: 'inside',
          withoutEnlargement: true 
        })
        .webp({ quality: 80 })
        .toFile(outputPath);
      
      // Return the relative path to the image
      return outputPath;
    } catch (error) {
      console.error('Error processing creek report image:', error);
      throw new Error('Failed to process image');
    }
  }
  
  /**
   * Get reports for a specific creek with pagination
   */
  async getCreekReports(creekId: number, page: number = 1, perPage: number = 10) {
    try {
      const offset = (page - 1) * perPage;
      
      // Only get verified reports
      const reports = await db.select()
        .from(creekReports)
        .where(
          and(
            eq(creekReports.creekId, creekId),
            eq(creekReports.status, 'verified')
          )
        )
        .orderBy(desc(creekReports.createdAt))
        .limit(perPage)
        .offset(offset);
      
      return reports;
    } catch (error) {
      console.error('Error getting creek reports:', error);
      throw error;
    }
  }
  
  /**
   * Get a specific report by ID
   */
  async getReportById(reportId: number) {
    try {
      const [report] = await db.select()
        .from(creekReports)
        .where(eq(creekReports.id, reportId))
        .limit(1);
      
      return report || null;
    } catch (error) {
      console.error('Error getting report by ID:', error);
      throw error;
    }
  }
  
  /**
   * Get reports submitted by a specific user with pagination
   */
  async getUserReports(userId: number, page: number = 1, perPage: number = 10) {
    try {
      const offset = (page - 1) * perPage;
      
      const reports = await db.select()
        .from(creekReports)
        .where(eq(creekReports.userId, userId))
        .orderBy(desc(creekReports.createdAt))
        .limit(perPage)
        .offset(offset);
      
      return reports;
    } catch (error) {
      console.error('Error getting user reports:', error);
      throw error;
    }
  }
  
  /**
   * Check if a user can receive a reward for reporting a creek
   * (prevents multiple rewards for the same creek within 24 hours)
   */
  async canUserReceiveRewardForCreek(userId: number, creekId: number): Promise<boolean> {
    try {
      // Get the most recent rewarded report for this user and creek
      const recentRewards = await db.select()
        .from(creekReports)
        .where(
          and(
            eq(creekReports.userId, userId),
            eq(creekReports.creekId, creekId),
            eq(creekReports.rewardGranted, true)
          )
        )
        .orderBy(desc(creekReports.createdAt))
        .limit(1);
      
      // If no recent rewards, user can receive a reward
      if (recentRewards.length === 0) {
        return true;
      }
      
      // Check if the most recent reward was more than REPORT_COOLDOWN_HOURS ago
      const lastRewardDate = recentRewards[0].rewardDate || recentRewards[0].createdAt;
      if (!lastRewardDate) return true;
      
      const hoursSinceLastReward = (Date.now() - lastRewardDate.getTime()) / (1000 * 60 * 60);
      
      return hoursSinceLastReward >= REPORT_COOLDOWN_HOURS;
    } catch (error) {
      console.error('Error checking reward eligibility:', error);
      return false; // Default to not rewarding in case of error
    }
  }
  
  /**
   * Check if a user has earned any badges based on their report history
   */
  async checkForBadgeAwards(userId: number) {
    try {
      // Get user's report count by different types
      const [reportCounts] = await db.select({
        totalCount: sql`COUNT(*)`,
        verifiedCount: sql`SUM(CASE WHEN ${creekReports.status} = 'verified' THEN 1 ELSE 0 END)`,
        helpfulCount: sql`SUM(CASE WHEN ${creekReports.helpfulCount} > 0 THEN 1 ELSE 0 END)`
      })
      .from(creekReports)
      .where(eq(creekReports.userId, userId));
      
      if (!reportCounts) return;
      
      // Convert counts to numbers
      const totalReports = Number(reportCounts.totalCount);
      const verifiedReports = Number(reportCounts.verifiedCount);
      const helpfulReports = Number(reportCounts.helpfulCount);
      
      // Get all available badges
      const availableBadges = await db.select()
        .from(creekReportBadges)
        .where(eq(creekReportBadges.isActive, true));
      
      // Get badges user already has
      const userBadges = await db.select()
        .from(userCreekReportBadges)
        .where(eq(userCreekReportBadges.userId, userId));
      
      const userBadgeIds = userBadges.map(badge => badge.badgeId);
      
      // Check each badge to see if user qualifies
      for (const badge of availableBadges) {
        // Skip if user already has this badge
        if (userBadgeIds.includes(badge.id)) continue;
        
        let qualifies = false;
        
        // Check qualification based on badge type
        if (badge.reportType === 'total' && totalReports >= badge.requiredReports!) {
          qualifies = true;
        } else if (badge.reportType === 'verified' && verifiedReports >= badge.requiredReports!) {
          qualifies = true;
        } else if (badge.reportType === 'helpful' && helpfulReports >= badge.requiredReports!) {
          qualifies = true;
        }
        
        // Award badge if user qualifies
        if (qualifies) {
          const bassCoinsReward = badge.bassCoinsReward || 0;
          
          // Add badge to user's collection
          await db.insert(userCreekReportBadges).values({
            userId,
            badgeId: badge.id,
            awardedAt: new Date(),
            bassCoinsAwarded: bassCoinsReward
          });
          
          // Award Bass Coins if there's a reward
          if (bassCoinsReward > 0) {
            await bassCoinService.awardBassCoin(
              userId,
              bassCoinsReward,
              'earned',
              `Badge earned: ${badge.name}`
            );
          }
        }
      }
    } catch (error) {
      console.error('Error checking for badge awards:', error);
    }
  }
}

// Export a singleton instance
export const creekReportService = new CreekReportService();