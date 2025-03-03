import { db } from './db';
import { eq, sql, and, gte, gt, count } from 'drizzle-orm';
import { 
  users, 
  bassCoinsAchievements, 
  userAchievements, 
  bassCoinsTransactions,
  bassCoinsFeatureStats
} from '../shared/schema';
import { 
  casts, 
  comments, 
  collections, 
  collectionItems, 
  creatorFollowers,
  permissions
} from '../db/schema';

/**
 * AchievementService - Manages verification and awarding of achievements
 */
export class AchievementService {
  /**
   * Track feature usage when a user uses a permission-based feature
   * This will update the feature stats and trigger achievement checks
   * 
   * @param userId The user ID that used the feature
   * @param permissionName The name of the permission used
   * @param metadata Optional metadata about the usage
   */
  public static async trackPermissionUsage(
    userId: number, 
    permissionName: string, 
    metadata: Record<string, any> = {}
  ): Promise<void> {
    try {
      console.log(`Tracking permission usage for user ${userId}: ${permissionName}`);
      
      // First get the permission record to get its ID
      const permissionResult = await db.execute(sql`
        SELECT id FROM permissions
        WHERE name = ${permissionName}
      `);
      
      if (!permissionResult.rows.length) {
        console.error(`Permission ${permissionName} not found`);
        return;
      }
      
      const permissionId = permissionResult.rows[0].id;
      
      // Check if there's an existing feature stats record
      const statsResult = await db.execute(sql`
        SELECT * FROM bass_coins_feature_stats
        WHERE user_id = ${userId} AND permission_id = ${permissionId}
      `);
      
      if (statsResult.rows.length) {
        // Update existing record
        await db.execute(sql`
          UPDATE bass_coins_feature_stats
          SET 
            usage_count = usage_count + 1,
            last_used_at = CURRENT_TIMESTAMP,
            metadata = COALESCE(metadata, '{}'::jsonb) || ${JSON.stringify(metadata)}::jsonb
          WHERE user_id = ${userId} AND permission_id = ${permissionId}
        `);
      } else {
        // Create a new record
        await db.execute(sql`
          INSERT INTO bass_coins_feature_stats 
          (user_id, permission_id, feature_name, usage_count, last_used_at, metadata)
          VALUES (
            ${userId}, 
            ${permissionId}, 
            ${permissionName}, 
            1, 
            CURRENT_TIMESTAMP, 
            ${JSON.stringify(metadata)}
          )
        `);
      }
      
      // Check for any achievements that might be earned through this permission usage
      await this.checkAchievements(userId);
      
      // Update the user's streak
      await this.updateStreak(userId);
      
    } catch (error) {
      console.error('Error tracking permission usage:', error);
    }
  }

  /**
   * Check if a user has earned any new achievements
   * @param userId The user ID to check
   */
  public static async checkAchievements(userId: number): Promise<void> {
    try {
      console.log(`Checking achievements for user ${userId}`);

      // Get all achievements
      const achievements = await db.select().from(bassCoinsAchievements).where(eq(bassCoinsAchievements.isActive, true));
      
      // Get already earned achievements for this user
      const earnedAchievements = await db.select({
        achievementId: userAchievements.achievementId
      }).from(userAchievements).where(eq(userAchievements.userId, userId));

      const earnedIds = earnedAchievements.map(ea => ea.achievementId);
      
      // Filter out already earned achievements
      const eligibleAchievements = achievements.filter(a => !earnedIds.includes(a.id));

      console.log(`Found ${eligibleAchievements.length} eligible achievements to check`);

      // Check each achievement
      for (const achievement of eligibleAchievements) {
        const requirement = achievement.requirement as { type: string; value: number };
        const isEarned = await this.verifyAchievement(userId, requirement);

        if (isEarned) {
          await this.awardAchievement(userId, achievement);
        }
      }
    } catch (error) {
      console.error('Error checking achievements:', error);
    }
  }

  /**
   * Award an achievement to a user
   * @param userId User ID to award the achievement to
   * @param achievement The achievement to award
   */
  private static async awardAchievement(userId: number, achievement: any): Promise<void> {
    try {
      console.log(`Awarding achievement ${achievement.name} to user ${userId}`);

      // Begin transaction
      await db.transaction(async (tx) => {
        // Record the achievement for the user
        await tx.insert(userAchievements).values({
          userId,
          achievementId: achievement.id,
        });

        // Add the reward to the user's balance via transaction
        await tx.insert(bassCoinsTransactions).values({
          userId,
          amount: achievement.rewardAmount,
          description: `Achievement unlocked: ${achievement.name}`,
          transactionType: 'awarded',
          metadata: { achievementId: achievement.id }
        });

        // Create notification for the user - using raw SQL due to schema complexity
        await tx.execute(sql`
          INSERT INTO notifications (user_id, type, message, is_read, metadata)
          VALUES (
            ${userId}, 
            'achievement', 
            ${`You've earned the "${achievement.name}" achievement and ${achievement.rewardAmount} Bass Coins!`}, 
            false,
            ${JSON.stringify({
              achievementId: achievement.id,
              name: achievement.name,
              description: achievement.description,
              tier: achievement.tier,
              icon: achievement.icon
            })}
          )
        `);
      });

      console.log(`Successfully awarded achievement ${achievement.name} to user ${userId}`);
    } catch (error) {
      console.error(`Error awarding achievement:`, error);
    }
  }

  /**
   * Verify if a user has met the requirements for an achievement
   * @param userId User ID to check
   * @param requirement Achievement requirement to verify
   */
  private static async verifyAchievement(userId: number, requirement: { type: string; value: number }): Promise<boolean> {
    try {
      const { type, value } = requirement;

      switch (type) {
        case 'balance': {
          // Check user's current balance
          const result = await db.execute(sql`
            SELECT SUM(amount) as total FROM bass_coins_transactions 
            WHERE user_id = ${userId}
          `);
          
          const total = parseFloat(result.rows[0]?.total || '0');
          return total >= value;
        }

        case 'streak': {
          // Check user's streak from leaderboard
          const result = await db.execute(sql`
            SELECT streak FROM bass_coins_leaderboard 
            WHERE user_id = ${userId}
          `);
          
          const streak = parseInt(result.rows[0]?.streak || '0');
          return streak >= value;
        }

        case 'casts': {
          // Count user's casts using raw SQL
          const result = await db.execute(sql`
            SELECT COUNT(*) as count FROM casts
            WHERE user_id = ${userId}
          `);
          
          const castCount = parseInt(result.rows[0]?.count || '0');
          return castCount >= value;
        }

        case 'comments': {
          // Count user's comments using raw SQL
          const result = await db.execute(sql`
            SELECT COUNT(*) as count FROM comments
            WHERE user_id = ${userId}
          `);
          
          const commentCount = parseInt(result.rows[0]?.count || '0');
          return commentCount >= value;
        }

        case 'collections': {
          // Count user's collections using raw SQL
          const result = await db.execute(sql`
            SELECT COUNT(*) as count FROM collections
            WHERE user_id = ${userId}
          `);
          
          const collectionCount = parseInt(result.rows[0]?.count || '0');
          return collectionCount >= value;
        }

        case 'collection_items': {
          // Count items in user's collections using raw SQL
          const result = await db.execute(sql`
            SELECT COUNT(ci.*) as count 
            FROM collection_items ci
            JOIN collections c ON ci.collection_id = c.id
            WHERE c.user_id = ${userId}
          `);
          
          const itemCount = parseInt(result.rows[0]?.count || '0');
          return itemCount >= value;
        }

        case 'follows': {
          // Count creators followed by user using raw SQL
          const result = await db.execute(sql`
            SELECT COUNT(*) as count FROM creator_followers
            WHERE user_id = ${userId}
          `);
          
          const followCount = parseInt(result.rows[0]?.count || '0');
          return followCount >= value;
        }

        case 'transactions': {
          // Count total transactions using raw SQL
          const result = await db.execute(sql`
            SELECT COUNT(*) as count FROM bass_coins_transactions
            WHERE user_id = ${userId}
          `);
          
          const transactionCount = parseInt(result.rows[0]?.count || '0');
          return transactionCount >= value;
        }
        
        case 'feature_usage': {
          // Check how many times a user has used a specific feature
          // First, get the feature name from value (stored in metadata)
          const achievementDetails = await db.execute(sql`
            SELECT metadata FROM bass_coins_achievements
            WHERE requirement->>'type' = 'feature_usage' AND id = ${requirement.value}
          `);
          
          if (!achievementDetails.rows.length) {
            return false;
          }
          
          const metadata = achievementDetails.rows[0].metadata || {};
          const featureName = metadata.featureName;
          const requiredCount = metadata.count || 1;
          
          if (!featureName) {
            return false;
          }
          
          // Check feature stats for this user and feature
          const result = await db.execute(sql`
            SELECT usage_count FROM bass_coins_feature_stats
            WHERE user_id = ${userId} AND feature_name = ${featureName}
          `);
          
          const usageCount = parseInt(result.rows[0]?.usage_count || '0');
          return usageCount >= requiredCount;
        }
        
        case 'distinct_features': {
          // Check how many different features a user has used
          const result = await db.execute(sql`
            SELECT COUNT(DISTINCT feature_name) as count 
            FROM bass_coins_feature_stats
            WHERE user_id = ${userId} AND usage_count > 0
          `);
          
          const distinctCount = parseInt(result.rows[0]?.count || '0');
          return distinctCount >= value;
        }
        
        case 'permission_usage': {
          // Check if user has used a specific permission-based feature
          // First, get the permission name from value (stored in metadata)
          const achievementDetails = await db.execute(sql`
            SELECT metadata FROM bass_coins_achievements
            WHERE requirement->>'type' = 'permission_usage' AND id = ${requirement.value}
          `);
          
          if (!achievementDetails.rows.length) {
            return false;
          }
          
          const metadata = achievementDetails.rows[0].metadata || {};
          const permissionName = metadata.permissionName;
          const requiredCount = metadata.count || 1;
          
          if (!permissionName) {
            return false;
          }
          
          // Get the permission ID
          const permissionResult = await db.execute(sql`
            SELECT id FROM permissions
            WHERE name = ${permissionName}
          `);
          
          if (!permissionResult.rows.length) {
            return false;
          }
          
          const permissionId = permissionResult.rows[0].id;
          
          // Check feature stats for this user and permission
          const result = await db.execute(sql`
            SELECT usage_count FROM bass_coins_feature_stats
            WHERE user_id = ${userId} AND permission_id = ${permissionId}
          `);
          
          const usageCount = parseInt(result.rows[0]?.usage_count || '0');
          return usageCount >= requiredCount;
        }

        default:
          console.error(`Unknown achievement requirement type: ${type}`);
          return false;
      }
    } catch (error) {
      console.error('Error verifying achievement:', error);
      return false;
    }
  }

  /**
   * Get a list of achievements for a user with their progress
   * @param userId User ID to get achievements for
   * @returns Array of achievements with completion status
   */
  public static async getUserAchievements(userId: number): Promise<any[]> {
    try {
      // Get all available achievements
      const achievementsResult = await db.query.bassCoinsAchievements.findMany({
        where: eq(bassCoinsAchievements.isActive, true),
        orderBy: (achievements, { asc }) => [
          asc(achievements.category),
          asc(achievements.tier)
        ]
      });

      // Get user's earned achievements
      const userAchievementsResult = await db.query.userAchievements.findMany({
        where: eq(userAchievements.userId, userId)
      });

      // Map user achievements to their IDs for easier lookup
      const earnedAchievementIds = new Set(
        userAchievementsResult.map(ua => ua.achievementId)
      );

      // For each achievement, calculate progress
      const achievementsWithProgress = await Promise.all(
        achievementsResult.map(async (achievement) => {
          const isEarned = earnedAchievementIds.has(achievement.id);
          
          // If already earned, progress is 100%
          if (isEarned) {
            return {
              ...achievement,
              earned: true,
              progress: 100,
              earnedAt: userAchievementsResult.find(ua => ua.achievementId === achievement.id)?.earnedAt
            };
          }
          
          // Otherwise calculate progress based on requirement type
          const requirement = achievement.requirement as { type: string; value: number };
          let progress = 0;
          
          try {
            if (requirement && requirement.type && requirement.value) {
              // Calculate progress percentage
              const currentValue = await this.getRequirementProgress(userId, requirement.type);
              progress = Math.min(100, Math.floor((currentValue / requirement.value) * 100));
            }
          } catch (e) {
            console.error(`Error calculating progress for achievement ${achievement.id}:`, e);
          }
          
          return {
            ...achievement,
            earned: false,
            progress,
            earnedAt: null
          };
        })
      );
      
      return achievementsWithProgress;
    } catch (error) {
      console.error('Error getting user achievements:', error);
      return [];
    }
  }
  
  /**
   * Get the current progress value for a specific requirement type
   * @param userId User ID to check progress for
   * @param requirementType The type of requirement to check
   * @returns Current value for the requirement
   */
  private static async getRequirementProgress(userId: number, requirementType: string): Promise<number> {
    switch (requirementType) {
      case 'followers':
        // Count number of creators followed
        const followResult = await db.execute(sql`
          SELECT COUNT(*) as count FROM creator_followers
          WHERE follower_id = ${userId}
        `);
        return parseInt(followResult.rows[0]?.count || '0');
        
      case 'transactions':
        // Count number of transactions
        const transactionsResult = await db.execute(sql`
          SELECT COUNT(*) as count FROM bass_coins_transactions
          WHERE user_id = ${userId}
        `);
        return parseInt(transactionsResult.rows[0]?.count || '0');
        
      case 'balance':
        // Get current balance
        const balanceResult = await db.execute(sql`
          SELECT COALESCE(SUM(CASE 
            WHEN transaction_type = 'awarded' OR transaction_type = 'earned' THEN amount::numeric
            WHEN transaction_type = 'spent' THEN -amount::numeric
            ELSE 0
          END), 0) as sum
          FROM bass_coins_transactions
          WHERE user_id = ${userId}
        `);
        return parseInt(balanceResult.rows[0]?.sum || '0');
        
      case 'posts':
        // Count number of casts
        const castsResult = await db.execute(sql`
          SELECT COUNT(*) as count FROM casts
          WHERE user_id = ${userId}
        `);
        return parseInt(castsResult.rows[0]?.count || '0');
        
      case 'comments':
        // Count number of comments
        const commentsResult = await db.execute(sql`
          SELECT COUNT(*) as count FROM comments
          WHERE user_id = ${userId}
        `);
        return parseInt(commentsResult.rows[0]?.count || '0');
        
      case 'collections':
        // Count number of collections
        const collectionsResult = await db.execute(sql`
          SELECT COUNT(*) as count FROM collections
          WHERE user_id = ${userId}
        `);
        return parseInt(collectionsResult.rows[0]?.count || '0');
        
      case 'streak':
        // Get current streak from leaderboard
        const streakResult = await db.execute(sql`
          SELECT current_streak as count FROM bass_coins_leaderboard
          WHERE user_id = ${userId}
        `);
        return parseInt(streakResult.rows[0]?.count || '0');
        
      default:
        return 0;
    }
  }

  /**
   * Update the user's streak and check for streak-based achievements
   * @param userId User ID to update streak for
   */
  public static async updateStreak(userId: number): Promise<void> {
    try {
      // Get the leaderboard entry for this user with raw SQL query
      const leaderboardResult = await db.execute(sql`
        SELECT * FROM bass_coins_leaderboard
        WHERE user_id = ${userId}
      `);
      
      const leaderboard = leaderboardResult.rows || [];
      
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
      
      let newStreak = 1;
      let shouldUpdateStreak = false;
      
      if (leaderboard.length > 0) {
        const entry = leaderboard[0];
        const lastEarnedAt = entry.last_earned_at ? new Date(entry.last_earned_at) : null;
        
        if (lastEarnedAt) {
          // If last earned was today, no streak update needed
          if (lastEarnedAt.toDateString() === now.toDateString()) {
            newStreak = parseInt(entry.streak);
          }
          // If last earned was yesterday, increment streak
          else if (lastEarnedAt.toDateString() === oneDayAgo.toDateString()) {
            newStreak = parseInt(entry.streak) + 1;
            shouldUpdateStreak = true;
          }
          // If last earned was 2+ days ago, reset streak to 1
          else {
            newStreak = 1;
            shouldUpdateStreak = true;
          }
        }
        
        // Update the leaderboard if streak changed or it's a new day
        if (shouldUpdateStreak || !lastEarnedAt || lastEarnedAt.toDateString() !== now.toDateString()) {
          await db.execute(sql`
            UPDATE bass_coins_leaderboard 
            SET streak = ${newStreak}, last_earned_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
            WHERE user_id = ${userId}
          `);
        }
      } else {
        // Create a new leaderboard entry for this user
        await db.execute(sql`
          INSERT INTO bass_coins_leaderboard (user_id, streak, last_earned_at)
          VALUES (${userId}, 1, CURRENT_TIMESTAMP)
        `);
      }
      
      // Check for streak-based achievements
      await this.checkAchievements(userId);
    } catch (error) {
      console.error('Error updating streak:', error);
    }
  }
}