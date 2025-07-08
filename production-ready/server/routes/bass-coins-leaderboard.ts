import { Router } from 'express';
import { db } from '../db';
import { bassCoinsLeaderboard, users } from '@shared/schema';
import { eq, sql, desc, asc } from 'drizzle-orm';

const router = Router();

// Get the overall leaderboard
router.get('/api/bass-coins/leaderboard', async (req, res) => {
  try {
    // Get the leaderboard type (earned, weekly, monthly)
    const type = req.query.type || 'earned';
    
    console.log('[API] Fetching leaderboard with type:', type);
    
    // Get the top users by total earned bass coins
    const leaderboardQuery = await db.execute(sql`
      SELECT 
        bcl.user_id, 
        bcl.total_earned, 
        bcl.weekly_earned, 
        bcl.monthly_earned,
        bcl.streak,
        u.username,
        u.avatar_url
      FROM 
        bass_coins_leaderboard bcl
      JOIN 
        users u ON bcl.user_id = u.id
      ORDER BY 
        CASE 
          WHEN ${type} = 'earned' THEN bcl.total_earned
          WHEN ${type} = 'weekly' THEN bcl.weekly_earned
          WHEN ${type} = 'monthly' THEN bcl.monthly_earned
          ELSE bcl.total_earned
        END DESC
      LIMIT 25
    `);
    
    return res.json(leaderboardQuery.rows.map((entry, index) => ({
      rank: index + 1,
      userId: entry.user_id,
      username: entry.username,
      avatarUrl: entry.avatar_url,
      totalEarned: entry.total_earned,
      weeklyEarned: entry.weekly_earned,
      monthlyEarned: entry.monthly_earned,
      streak: entry.streak
    })));
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    return res.status(500).json({
      error: 'Failed to fetch leaderboard',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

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