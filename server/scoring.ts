
import { db } from './db';
import { creators, casts, comments, creatorFollowers } from '../db/schema';
import { creatorScoringHistory } from '@shared/schema';
import { eq, and, gte, sql } from 'drizzle-orm';
import { subDays } from 'date-fns';

export async function calculateCreatorScores() {
  console.log("Calculating creator scores...");
  try {
    const allCreators = await db.select().from(creators);
    console.log(`Found ${allCreators.length} creators`);
    
    // Check for existence of required tables
    try {
      const tableCheck = await db.execute(sql`SELECT * FROM creator_scoring_history LIMIT 1`);
      console.log("Creator scoring history table exists:", tableCheck);
    } catch (error) {
      console.error("Error checking creator_scoring_history table:", error);
    }
  
    for (const creator of allCreators) {
      console.log(`Processing creator ID: ${creator.id}`);
      const fifteenDaysAgo = subDays(new Date(), 15);
      
      // Get creator's casts
      const creatorCasts = await db.select().from(casts)
        .where(and(
          eq(casts.creatorId, creator.id),
          gte(casts.createdAt, fifteenDaysAgo)
        ));
      
      console.log(`Found ${creatorCasts.length} casts for creator ${creator.id}`);
        
      // Calculate engagement metrics
      const totalLikes = creatorCasts.reduce((sum, cast) => sum + (cast.likes || 0), 0);
      const totalViews = creatorCasts.reduce((sum, cast) => sum + (cast.views || 0), 0);
      const totalClickThroughs = creatorCasts.reduce((sum, cast) => sum + (cast.clickThroughs || 0), 0);
      
      // Get comment count
      let commentCount = 0;
      if (creatorCasts.length > 0) {
        // SQL array must be properly formatted with curly braces
        const castIds = creatorCasts.map(c => c.id);
        const commentResult = await db
          .select({ 
            commentCount: sql<number>`count(*)` 
          })
          .from(comments)
          .where(
            and(
              // Not using ANY with array parameter - we'll query each ID individually
              // This avoids array formatting issues
              sql`${comments.castId} IN (${sql.join(castIds, sql`, `)})`
            )
          );
          
        commentCount = commentResult[0]?.commentCount || 0;
      }
      
      // Get follower growth
      let followerCount = 0;
      const followerResult = await db
        .select({
          followerCount: sql<number>`count(*)`
        })
        .from(creatorFollowers)
        .where(and(
          eq(creatorFollowers.creatorId, creator.id),
          gte(creatorFollowers.createdAt, fifteenDaysAgo)
        ));
        
      followerCount = followerResult[0]?.followerCount || 0;

      console.log(`Metrics for creator ${creator.id}:`, {
        totalLikes,
        totalViews,
        totalClickThroughs,
        commentCount,
        followerCount
      });

      // Calculate content quality score (0-100)
      const contentQualityScore = calculateContentQualityScore({
        totalCasts: creatorCasts.length,
        totalLikes,
        totalViews,
        commentCount,
        followerGrowth: followerCount,
        totalClickThroughs
      });

      // Calculate internal rating (0-10)
      const internalRating = calculateInternalRating({
        contentQualityScore,
        consistencyScore: getConsistencyScore(creatorCasts),
        engagementRate: getEngagementRate(totalLikes, totalViews, commentCount)
      });

      console.log(`Scores for creator ${creator.id}:`, {
        contentQualityScore,
        internalRating
      });

      try {
        // Convert numeric values to strings for proper PostgreSQL compatibility
        const engagementRateValue = getEngagementRate(totalLikes, totalViews, commentCount);
        const clickThroughRateValue = (totalViews > 0) ? (totalClickThroughs / totalViews) * 100 : 0;
        
        // Store scoring history - converting numeric values to strings
        await db.insert(creatorScoringHistory).values({
          creatorId: creator.id,
          internalRating: String(internalRating),
          contentQualityScore: String(contentQualityScore),
          engagementRate: String(engagementRateValue),
          totalLikes,
          totalViews,
          totalClickThroughs,
          clickThroughRate: String(clickThroughRateValue),
          calculatedAt: new Date()
        });

        // Update creator scores - using Math.round to properly convert floating point to integer
        // This is required because the schema defines these fields as integers
        // Logging values for debugging
        const roundedRating = Math.round(internalRating);
        const roundedQuality = Math.round(contentQualityScore);
        
        console.log(`Updating creator ${creator.id} with scores:`, {
          internal_rating: roundedRating,
          content_quality_score: roundedQuality
        });
        
        await db.update(creators)
          .set({
            internal_rating: roundedRating,
            content_quality_score: roundedQuality
          })
          .where(eq(creators.id, creator.id));
          
        console.log(`Successfully updated scores for creator ${creator.id}`);
      } catch (error) {
        console.error(`Error updating scores for creator ${creator.id}:`, error);
      }
    }
    
    console.log("Creator scoring calculation completed successfully");
  } catch (error) {
    console.error("Error in calculateCreatorScores:", error);
  }
}

function calculateContentQualityScore({
  totalCasts,
  totalLikes,
  totalViews,
  commentCount,
  followerGrowth,
  totalClickThroughs
}: {
  totalCasts: number;
  totalLikes: number;
  totalViews: number;
  commentCount: number;
  followerGrowth: number;
  totalClickThroughs: number;
}): number {
  const engagementWeight = 0.35;
  const consistencyWeight = 0.25;
  const growthWeight = 0.20;
  const clickThroughWeight = 0.20;

  const engagementScore = ((totalLikes + commentCount) / (totalViews || 1)) * 100;
  const consistencyScore = Math.min((totalCasts / 15) * 100, 100); // Ideal: 1 cast per day
  const growthScore = Math.min((followerGrowth / 100) * 100, 100);
  const clickThroughScore = (totalViews > 0) ? Math.min((totalClickThroughs / totalViews) * 100, 100) : 0;

  return Math.min(
    (engagementScore * engagementWeight) +
    (consistencyScore * consistencyWeight) +
    (growthScore * growthWeight) +
    (clickThroughScore * clickThroughWeight),
    100
  );
}

function calculateInternalRating({
  contentQualityScore,
  consistencyScore,
  engagementRate
}: {
  contentQualityScore: number;
  consistencyScore: number;
  engagementRate: number;
}): number {
  return Math.min(
    ((contentQualityScore / 100) * 0.5) +
    ((consistencyScore / 100) * 0.3) +
    ((engagementRate / 100) * 0.2),
    10
  ) * 10;
}

function getConsistencyScore(casts: any[]): number {
  const daysBetweenPosts = [];
  const sortedCasts = [...casts].sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  for (let i = 1; i < sortedCasts.length; i++) {
    const dayDiff = Math.abs(
      (new Date(sortedCasts[i].createdAt).getTime() - 
       new Date(sortedCasts[i-1].createdAt).getTime()) / (1000 * 60 * 60 * 24)
    );
    daysBetweenPosts.push(dayDiff);
  }

  const avgDaysBetween = daysBetweenPosts.length > 0 
    ? daysBetweenPosts.reduce((sum, days) => sum + days, 0) / daysBetweenPosts.length
    : 15;

  return Math.max(0, 100 - (avgDaysBetween * 6.67)); // Perfect score at 1 post per day
}

function getEngagementRate(likes: number, views: number, comments: number): number {
  if (!views) return 0;
  return ((likes + (comments * 2)) / views) * 100;
}
