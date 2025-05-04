import { db } from "../db";
import { creekReports, creekReportBadges, userCreekReportBadges } from "../../db/creek-reports-schema";
import { CreekReport, InsertCreekReport } from "../../db/creek-reports-schema";
import { eq, and, gte, lte } from "drizzle-orm";
import { BassCoinService } from "./bass-coin-service";
import { NotificationService } from "./notification-service";
import { WeatherService } from "./weather-service";
import * as path from "path";
import * as fs from "fs";
import { v4 as uuidv4 } from "uuid";

export class CreekReportService {
  private bassCoinService: BassCoinService;
  private notificationService: NotificationService;
  private weatherService: WeatherService;
  
  constructor() {
    this.bassCoinService = new BassCoinService();
    this.notificationService = new NotificationService();
    this.weatherService = new WeatherService();
  }
  
  /**
   * Submit a new creek report with image
   */
  async submitCreekReport(userId: number, reportData: Omit<InsertCreekReport, 'id' | 'createdAt' | 'updatedAt'>, 
                          imageFile: Express.Multer.File): Promise<CreekReport> {
    try {
      // 1. Save the image
      const imageUrl = await this.saveReportImage(imageFile);
      
      // 2. Get current weather data for the creek location
      const weatherData = await this.weatherService.getWeatherByCoordinates(
        reportData.locationData?.latitude, 
        reportData.locationData?.longitude
      );
      
      // 3. Create the creek report
      const [creekReport] = await db.insert(creekReports).values({
        ...reportData,
        userId,
        imageUrl,
        capturedWeatherData: weatherData,
        status: "pending",
      }).returning();
      
      // 4. Schedule verification (can be immediate or delayed)
      await this.scheduleReportVerification(creekReport.id);
      
      return creekReport;
    } catch (error) {
      console.error("Error submitting creek report:", error);
      throw error;
    }
  }
  
  /**
   * Save uploaded image to the filesystem
   */
  private async saveReportImage(file: Express.Multer.File): Promise<string> {
    const uploadsDir = path.join(process.cwd(), "uploads");
    
    // Ensure uploads directory exists
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    // Generate unique filename
    const uniqueFilename = `${uuidv4()}${path.extname(file.originalname)}`;
    const filePath = path.join(uploadsDir, uniqueFilename);
    
    // Write file to disk
    await fs.promises.writeFile(filePath, file.buffer);
    
    // Return the relative path to be saved in the database
    return `/uploads/${uniqueFilename}`;
  }
  
  /**
   * Schedule the verification of a report (can be immediate or delayed)
   */
  async scheduleReportVerification(reportId: number): Promise<void> {
    // For now, we'll verify immediately, but this could be scheduled
    // for batch processing in a production environment
    await this.verifyReport(reportId);
  }
  
  /**
   * Verify a creek report by cross-referencing with weather data
   */
  async verifyReport(reportId: number): Promise<void> {
    try {
      // 1. Get the report
      const [report] = await db.select().from(creekReports).where(eq(creekReports.id, reportId));
      
      if (!report) {
        throw new Error(`Report with ID ${reportId} not found`);
      }
      
      // 2. Get the verification weather data (could be from a different source)
      const verificationWeatherData = await this.weatherService.getWeatherByCoordinates(
        report.locationData?.latitude, 
        report.locationData?.longitude
      );
      
      // 3. Calculate accuracy score by comparing reported conditions with weather data
      const accuracyScore = this.calculateAccuracyScore(report, verificationWeatherData);
      
      // 4. Check if user already received a reward for this creek today
      const canReceiveReward = await this.canUserReceiveRewardForCreek(
        report.userId, 
        report.creekId
      );
      
      // 5. Update the report with verification data
      await db.update(creekReports)
        .set({
          verificationWeatherData,
          accuracyScore,
          verifiedBySystem: true,
          verifiedAt: new Date(),
          status: accuracyScore >= 70 ? "verified" : "disputed",
          rewardGranted: canReceiveReward && accuracyScore >= 70,
          rewardAmount: canReceiveReward && accuracyScore >= 70 ? this.calculateRewardAmount(accuracyScore) : 0,
          rewardDate: canReceiveReward && accuracyScore >= 70 ? new Date() : null,
        })
        .where(eq(creekReports.id, reportId));
        
      // 6. Award Bass Coins if verified and eligible
      if (canReceiveReward && accuracyScore >= 70) {
        const rewardAmount = this.calculateRewardAmount(accuracyScore);
        await this.awardBassCoinForAccurateReport(report.userId, report.creekId, rewardAmount);
        
        // Check for and award badges
        await this.checkAndAwardBadges(report.userId);
      }
      
      // 7. Send notification to user about verification result
      await this.sendVerificationNotification(report.userId, accuracyScore >= 70, accuracyScore);
      
    } catch (error) {
      console.error("Error verifying creek report:", error);
      throw error;
    }
  }
  
  /**
   * Check if a user can receive a reward for a creek today
   * (Users can only earn rewards once per day per creek)
   */
  async canUserReceiveRewardForCreek(userId: number, creekId: number): Promise<boolean> {
    // Get today's date at 00:00:00
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Get tomorrow's date at 00:00:00
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Check if the user has already received a reward for this creek today
    const existingRewards = await db.select()
      .from(creekReports)
      .where(
        and(
          eq(creekReports.userId, userId),
          eq(creekReports.creekId, creekId),
          eq(creekReports.rewardGranted, true),
          gte(creekReports.rewardDate!, today),
          lte(creekReports.rewardDate!, tomorrow)
        )
      );
    
    // User can receive reward if they haven't already received one today
    return existingRewards.length === 0;
  }
  
  /**
   * Calculate accuracy score based on reported conditions vs. weather data
   * Returns a score from 0-100
   */
  private calculateAccuracyScore(report: CreekReport, weatherData: any): number {
    let score = 0;
    const maxScore = 100;
    
    // If no weather data is available, we can't verify - default to medium score
    if (!weatherData || !report.capturedWeatherData) {
      return 50;
    }
    
    // 1. Compare precipitation with water level and flow rate
    // Example: If there's heavy rain, the water level should be higher
    if (weatherData.precipitation) {
      const precipitation = weatherData.precipitation;
      
      // Check water level matches precipitation
      if (
        (precipitation > 10 && ["high", "very_high", "flooding"].includes(report.waterLevel)) ||
        (precipitation > 5 && precipitation <= 10 && ["normal", "high"].includes(report.waterLevel)) ||
        (precipitation <= 5 && precipitation > 0 && ["normal", "low"].includes(report.waterLevel)) ||
        (precipitation === 0 && ["low", "very_low"].includes(report.waterLevel))
      ) {
        score += 25; // Water level matches precipitation
      }
      
      // Check flow rate matches precipitation
      if (
        (precipitation > 10 && ["fast", "very_fast", "rapid"].includes(report.flowRate)) ||
        (precipitation > 5 && precipitation <= 10 && ["moderate", "fast"].includes(report.flowRate)) ||
        (precipitation <= 5 && precipitation > 0 && ["slow", "moderate"].includes(report.flowRate)) ||
        (precipitation === 0 && ["stagnant", "very_slow", "slow"].includes(report.flowRate))
      ) {
        score += 25; // Flow rate matches precipitation
      }
    } else {
      // No precipitation data, give partial credit
      score += 25;
    }
    
    // 2. Compare recent weather with water clarity
    // Example: After heavy rain, water should be murky
    if (weatherData.recent_precipitation) {
      const recentPrecipitation = weatherData.recent_precipitation;
      
      if (
        (recentPrecipitation > 20 && ["murky", "very_murky", "opaque"].includes(report.waterClarity)) ||
        (recentPrecipitation > 10 && recentPrecipitation <= 20 && ["slightly_murky", "murky"].includes(report.waterClarity)) ||
        (recentPrecipitation > 0 && recentPrecipitation <= 10 && ["clear", "slightly_murky"].includes(report.waterClarity)) ||
        (recentPrecipitation === 0 && ["crystal_clear", "clear"].includes(report.waterClarity))
      ) {
        score += 25; // Water clarity matches recent precipitation
      }
    } else {
      // No recent precipitation data, give partial credit
      score += 15;
    }
    
    // 3. Compare wind speed with debris 
    // Example: High winds should cause more debris
    if (weatherData.wind_speed) {
      const windSpeed = weatherData.wind_speed;
      
      if (
        (windSpeed > 30 && ["moderate", "significant", "heavy"].includes(report.debris)) ||
        (windSpeed > 15 && windSpeed <= 30 && ["minimal", "moderate"].includes(report.debris)) ||
        (windSpeed <= 15 && ["none", "minimal"].includes(report.debris))
      ) {
        score += 25; // Debris matches wind speed
      }
    } else {
      // No wind speed data, give partial credit
      score += 15;
    }
    
    // Ensure score is between 0 and 100
    return Math.min(Math.max(score, 0), maxScore);
  }
  
  /**
   * Calculate reward amount based on accuracy score
   */
  private calculateRewardAmount(accuracyScore: number): number {
    // Base reward of 5 Bass Coins
    let reward = 5;
    
    // Additional coins for higher accuracy
    if (accuracyScore >= 90) {
      reward += 10; // 15 total for 90-100% accuracy
    } else if (accuracyScore >= 80) {
      reward += 5; // 10 total for 80-89% accuracy
    }
    
    return reward;
  }
  
  /**
   * Award Bass Coins for accurate report
   */
  private async awardBassCoinForAccurateReport(userId: number, creekId: number, amount: number): Promise<void> {
    await this.bassCoinService.awardBassCoin(
      userId,
      amount,
      "earned",
      `Accurate creek report reward for Creek #${creekId}`
    );
  }
  
  /**
   * Check if user qualifies for any badges and award them
   */
  private async checkAndAwardBadges(userId: number): Promise<void> {
    // Get all user's approved reports
    const userReports = await db.select()
      .from(creekReports)
      .where(
        and(
          eq(creekReports.userId, userId),
          eq(creekReports.status, "verified")
        )
      );
    
    // Get all badges
    const badges = await db.select().from(creekReportBadges);
    
    // Get user's existing badges
    const userBadges = await db.select()
      .from(userCreekReportBadges)
      .where(eq(userCreekReportBadges.userId, userId));
    
    // Check each badge
    for (const badge of badges) {
      // Skip if user already has this badge
      if (userBadges.some(ub => ub.badgeId === badge.id)) {
        continue;
      }
      
      // Count reports that qualify for this badge
      let qualifyingReports = userReports;
      
      // Filter by report type if badge requires specific type
      if (badge.reportType) {
        qualifyingReports = qualifyingReports.filter(
          report => report.reportType === badge.reportType
        );
      }
      
      // Award badge if user has enough qualifying reports
      if (qualifyingReports.length >= badge.requiredReports) {
        await this.awardBadge(userId, badge.id);
      }
    }
  }
  
  /**
   * Award a badge to a user
   */
  private async awardBadge(userId: number, badgeId: number): Promise<void> {
    // Get the badge
    const [badge] = await db.select().from(creekReportBadges).where(eq(creekReportBadges.id, badgeId));
    
    if (!badge) {
      throw new Error(`Badge with ID ${badgeId} not found`);
    }
    
    // Add badge to user
    await db.insert(userCreekReportBadges).values({
      userId,
      badgeId,
    });
    
    // Award Bass Coins if badge has a reward
    if (badge.bassCoinsReward > 0) {
      await this.bassCoinService.awardBassCoin(
        userId,
        badge.bassCoinsReward,
        "earned",
        `Earned ${badge.name} badge`
      );
      
      // Mark Bass Coins as awarded
      await db.update(userCreekReportBadges)
        .set({ bassCoinsAwarded: true })
        .where(
          and(
            eq(userCreekReportBadges.userId, userId),
            eq(userCreekReportBadges.badgeId, badgeId)
          )
        );
    }
    
    // Send notification
    await this.notificationService.sendNotification(
      userId,
      "badge_earned",
      `You earned the ${badge.name} badge!`,
      { badgeId, badgeName: badge.name }
    );
  }
  
  /**
   * Send notification about verification result
   */
  private async sendVerificationNotification(
    userId: number, 
    isVerified: boolean, 
    accuracyScore: number
  ): Promise<void> {
    if (isVerified) {
      await this.notificationService.sendNotification(
        userId,
        "creek_report_verified",
        `Your creek report was verified with ${accuracyScore}% accuracy!`,
        { accuracyScore }
      );
    } else {
      await this.notificationService.sendNotification(
        userId,
        "creek_report_disputed",
        `Your creek report couldn't be verified (${accuracyScore}% accuracy). Try again with more accurate information.`,
        { accuracyScore }
      );
    }
  }
  
  /**
   * Get user's reports with pagination
   */
  async getUserReports(userId: number, page: number = 1, perPage: number = 10): Promise<CreekReport[]> {
    const offset = (page - 1) * perPage;
    
    return await db.select()
      .from(creekReports)
      .where(eq(creekReports.userId, userId))
      .orderBy(creekReports.createdAt)
      .limit(perPage)
      .offset(offset);
  }
  
  /**
   * Get report by ID
   */
  async getReportById(reportId: number): Promise<CreekReport | undefined> {
    const [report] = await db.select()
      .from(creekReports)
      .where(eq(creekReports.id, reportId));
    
    return report;
  }
  
  /**
   * Get recent reports for a creek
   */
  async getCreekReports(creekId: number, page: number = 1, perPage: number = 10): Promise<CreekReport[]> {
    const offset = (page - 1) * perPage;
    
    return await db.select()
      .from(creekReports)
      .where(
        and(
          eq(creekReports.creekId, creekId),
          eq(creekReports.status, "verified")
        )
      )
      .orderBy(creekReports.createdAt)
      .limit(perPage)
      .offset(offset);
  }
}

// Singleton instance
export const creekReportService = new CreekReportService();