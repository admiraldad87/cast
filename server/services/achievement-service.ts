import { db } from "../db";
import { 
  bassCoinsAchievements, 
  userAchievements, 
  trips, 
  tripCatches, 
  tripWaypoints,
  users,
  bassCoinsTransactions
} from "@shared/schema";
import { eq, sql, and, count } from "drizzle-orm";
import { notificationService } from "./notification-service";

interface AchievementRequirement {
  type: 'trip_count' | 'distance' | 'catches_per_trip' | 'photos_per_trip' | 'early_trips' | 'late_trips' | 'species_diversity' | 'duration' | 'streak';
  value: number;
  condition?: 'greater_than' | 'equal_to' | 'within_days';
}

export class AchievementService {
  constructor() {
    // Using the existing notification service singleton
  }

  // Initialize default trip achievements
  async initializeDefaultAchievements(): Promise<void> {
    console.log("Trip achievements are already initialized in the database during migration.");
    console.log("✅ Trip achievements are available in the existing achievement system");
  }

  // Check and award achievements for a specific trip
  async checkTripAchievements(tripId: number, userId: number): Promise<any[]> {
    const newAchievements: any[] = [];
    
    try {
      // Get all active trip-related achievements
      const achievements = await db.select()
        .from(bassCoinsAchievements)
        .where(and(
          eq(bassCoinsAchievements.isActive, true),
          eq(bassCoinsAchievements.category, 'trips')
        ));

      // Get user's existing achievements to avoid duplicates
      const existingAchievements = await db.select()
        .from(userAchievements)
        .where(eq(userAchievements.userId, userId));

      const existingAchievementIds = new Set(existingAchievements.map(a => a.achievementId));

      for (const achievement of achievements) {
        if (existingAchievementIds.has(achievement.id)) continue;

        const requirement = achievement.requirement as AchievementRequirement;
        const isEarned = await this.checkRequirement(userId, tripId, requirement);

        if (isEarned) {
          const newAchievement = await this.awardAchievement(userId, achievement.id);
          if (newAchievement) {
            newAchievements.push(newAchievement);
            await this.handleAchievementReward(userId, achievement);
          }
        }
      }
    } catch (error) {
      console.error('Error checking trip achievements:', error);
    }

    return newAchievements;
  }

  // Check if user meets achievement requirement
  private async checkRequirement(
    userId: number, 
    tripId: number, 
    requirement: AchievementRequirement
  ): Promise<boolean> {
    try {
      switch (requirement.type) {
        case 'trip_count':
          const completedTrips = await db.select({ count: count() })
            .from(trips)
            .where(and(
              eq(trips.userId, userId),
              eq(trips.status, 'completed')
            ));
          return completedTrips[0]?.count >= requirement.value;

        case 'distance':
          const totalDistance = await db.select({
            total: sql<number>`SUM(CASE WHEN ${trips.status} = 'completed' THEN COALESCE(${trips.totalDistance}, 0) ELSE 0 END)`
          })
          .from(trips)
          .where(eq(trips.userId, userId));
          return (totalDistance[0]?.total || 0) >= requirement.value;

        case 'catches_per_trip':
          const catchCount = await db.select({ count: count() })
            .from(tripCatches)
            .where(eq(tripCatches.tripId, tripId));
          return catchCount[0]?.count >= requirement.value;

        case 'photos_per_trip':
          const trip = await db.select()
            .from(trips)
            .where(eq(trips.id, tripId))
            .limit(1);
          const photoCount = trip[0]?.photoUrls?.length || 0;
          return photoCount >= requirement.value;

        case 'early_trips':
          const earlyTrips = await db.select({ count: count() })
            .from(trips)
            .where(and(
              eq(trips.userId, userId),
              eq(trips.status, 'completed'),
              sql`EXTRACT(HOUR FROM ${trips.startDateTime}) < 6`
            ));
          return earlyTrips[0]?.count >= requirement.value;

        case 'late_trips':
          const lateTrips = await db.select({ count: count() })
            .from(trips)
            .where(and(
              eq(trips.userId, userId),
              eq(trips.status, 'completed'),
              sql`EXTRACT(HOUR FROM ${trips.endDateTime}) >= 20`
            ));
          return lateTrips[0]?.count >= requirement.value;

        case 'species_diversity':
          const speciesCount = await db.select({
            count: sql<number>`COUNT(DISTINCT ${tripCatches.species})`
          })
          .from(tripCatches)
          .where(eq(tripCatches.tripId, tripId));
          return (speciesCount[0]?.count || 0) >= requirement.value;

        case 'duration':
          const tripData = await db.select()
            .from(trips)
            .where(eq(trips.id, tripId))
            .limit(1);
          
          if (!tripData[0]?.startDateTime || !tripData[0]?.endDateTime) return false;
          
          const duration = (new Date(tripData[0].endDateTime).getTime() - 
                          new Date(tripData[0].startDateTime).getTime()) / (1000 * 60 * 60);
          return duration >= requirement.value;

        default:
          return false;
      }
    } catch (error) {
      console.error('Error checking requirement:', error);
      return false;
    }
  }

  // Award achievement to user
  private async awardAchievement(
    userId: number, 
    achievementId: number
  ): Promise<any | null> {
    try {
      const [newAchievement] = await db.insert(userAchievements)
        .values({
          userId,
          achievementId
        })
        .returning();

      // Send notification
      await notificationService.sendAchievementNotification(userId, achievementId);

      return newAchievement;
    } catch (error) {
      console.error('Error awarding achievement:', error);
      return null;
    }
  }

  // Handle rewards for earning achievement
  private async handleAchievementReward(userId: number, achievement: any): Promise<void> {
    if (achievement.rewardAmount > 0) {
      try {
        // Award Bass Coins
        await db.insert(bassCoinsTransactions).values({
          userId,
          amount: achievement.rewardAmount.toString(),
          description: `Achievement earned: ${achievement.name}`,
          transactionType: 'awarded',
          metadata: {
            achievementId: achievement.id,
            achievementName: achievement.name
          }
        });

        console.log(`Awarded ${achievement.rewardAmount} Bass Coins to user ${userId} for ${achievement.name}`);
      } catch (error) {
        console.error('Error handling achievement reward:', error);
      }
    }
  }

  // Get user's achievements with details
  async getUserAchievements(userId: number): Promise<any[]> {
    try {
      const achievements = await db.select({
        id: userAchievements.id,
        userId: userAchievements.userId,
        achievementId: userAchievements.achievementId,
        earnedAt: userAchievements.earnedAt,
        achievement: {
          id: bassCoinsAchievements.id,
          name: bassCoinsAchievements.name,
          description: bassCoinsAchievements.description,
          icon: bassCoinsAchievements.icon,
          category: bassCoinsAchievements.category,
          tier: bassCoinsAchievements.tier,
          requirement: bassCoinsAchievements.requirement,
          rewardAmount: bassCoinsAchievements.rewardAmount,
          isActive: bassCoinsAchievements.isActive,
          createdAt: bassCoinsAchievements.createdAt
        }
      })
      .from(userAchievements)
      .innerJoin(bassCoinsAchievements, eq(userAchievements.achievementId, bassCoinsAchievements.id))
      .where(and(
        eq(userAchievements.userId, userId),
        eq(bassCoinsAchievements.category, 'trips')
      ))
      .orderBy(userAchievements.earnedAt);

      return achievements;
    } catch (error) {
      console.error('Error getting user achievements:', error);
      return [];
    }
  }

  // Get all achievements with progress for user
  async getAchievementsWithProgress(userId: number): Promise<any[]> {
    try {
      const allAchievements = await db.select()
        .from(bassCoinsAchievements)
        .where(and(
          eq(bassCoinsAchievements.isActive, true),
          eq(bassCoinsAchievements.category, 'trips')
        ));

      const userAchievements = await this.getUserAchievements(userId);
      const earnedIds = new Set(userAchievements.map(ua => ua.achievementId));

      const achievementsWithProgress = await Promise.all(
        allAchievements.map(async (achievement) => {
          const isEarned = earnedIds.has(achievement.id);
          const progress = isEarned ? 100 : await this.calculateProgress(userId, achievement.requirement as AchievementRequirement);
          
          return {
            ...achievement,
            isEarned,
            progress,
            earnedAt: userAchievements.find(ua => ua.achievementId === achievement.id)?.earnedAt || null
          };
        })
      );

      return achievementsWithProgress;
    } catch (error) {
      console.error('Error getting achievements with progress:', error);
      return [];
    }
  }

  // Calculate progress towards achievement
  private async calculateProgress(userId: number, requirement: AchievementRequirement): Promise<number> {
    try {
      let current = 0;
      
      switch (requirement.type) {
        case 'trip_count':
          const tripCount = await db.select({ count: count() })
            .from(trips)
            .where(and(
              eq(trips.userId, userId),
              eq(trips.status, 'completed')
            ));
          current = tripCount[0]?.count || 0;
          break;

        case 'distance':
          const distance = await db.select({
            total: sql<number>`SUM(CASE WHEN ${trips.status} = 'completed' THEN COALESCE(${trips.totalDistance}, 0) ELSE 0 END)`
          })
          .from(trips)
          .where(eq(trips.userId, userId));
          current = distance[0]?.total || 0;
          break;

        case 'catches_per_trip':
        case 'photos_per_trip':
        case 'species_diversity':
          // These are per-trip achievements, progress should be 0 unless completed
          current = 0;
          break;

        case 'early_trips':
          const earlyTripsProg = await db.select({ count: count() })
            .from(trips)
            .where(and(
              eq(trips.userId, userId),
              eq(trips.status, 'completed'),
              sql`EXTRACT(HOUR FROM ${trips.startDateTime}) < 6`
            ));
          current = earlyTripsProg[0]?.count || 0;
          break;

        case 'late_trips':
          const lateTripsProg = await db.select({ count: count() })
            .from(trips)
            .where(and(
              eq(trips.userId, userId),
              eq(trips.status, 'completed'),
              sql`EXTRACT(HOUR FROM ${trips.endDateTime}) >= 20`
            ));
          current = lateTripsProg[0]?.count || 0;
          break;
      }

      return Math.min(100, Math.round((current / requirement.value) * 100));
    } catch (error) {
      console.error('Error calculating progress:', error);
      return 0;
    }
  }
}