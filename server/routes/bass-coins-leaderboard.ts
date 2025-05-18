import { Router } from 'express';
import { db } from '../db';
import { bassCoinsLeaderboard, users } from '@shared/schema';
import { eq, sql } from 'drizzle-orm';

const router = Router();

// Get user rank in bass coins leaderboard
router.get('/api/bass-coins/leaderboard/user-rank', async (req, res) => {
  if (!req.user?.id) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    // Check if user exists in the leaderboard using raw SQL
    const userRankQuery = await db.execute(sql`
      SELECT * FROM bass_coins_leaderboard
      WHERE user_id = ${req.user.id}
    `);
    
    const userRank = userRankQuery.rows[0];

    if (!userRank) {
      return res.status(200).json({
        rank: null,
        message: 'You are not on the leaderboard yet'
      });
    }

    // Count how many users have more total earned than this user
    const higherRankedCountQuery = await db.execute(sql`
      SELECT COUNT(*) as higher_rank_count
      FROM bass_coins_leaderboard
      WHERE total_earned > ${userRank.total_earned}
      AND user_id <> ${req.user.id}
    `);

    // User's rank is the count of users with more coins + 1
    const rank = Number(higherRankedCountQuery.rows[0].higher_rank_count) + 1;

    return res.json({
      rank,
      totalEarned: userRank.total_earned,
      weeklyEarned: userRank.weekly_earned,
      monthlyEarned: userRank.monthly_earned,
      streak: userRank.streak
    });
  } catch (error) {
    console.error('Error fetching user leaderboard rank:', error);
    return res.status(500).json({
      error: 'Failed to fetch leaderboard rank',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;