
import { Router } from 'express';
import { db } from '../db';
import { users, casts, collections, comments, statistics } from '../db/schema';
import { sql } from 'drizzle-orm';
import { subDays, startOfDay, format } from 'date-fns';

const router = Router();

router.get('/live', async (_req, res) => {
  try {
    // Get current stats
    const [{ count: totalUsers }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users);

    const [{ count: totalCasts }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(casts);

    const [{ count: totalCollections }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(collections);

    const [{ sum: totalViews }] = await db
      .select({ sum: sql<number>`coalesce(sum((metadata->>'views')::int), 0)` })
      .from(casts);

    const [{ sum: totalLikes }] = await db
      .select({ sum: sql<number>`coalesce(sum(likes), 0)` })
      .from(casts);

    const [{ count: totalComments }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(comments);

    // Get snapshots for 7 and 14 days ago
    const sevenDaysAgo = format(subDays(startOfDay(new Date()), 7), 'yyyy-MM-dd');
    const fourteenDaysAgo = format(subDays(startOfDay(new Date()), 14), 'yyyy-MM-dd');

    const [sevenDaySnapshot] = await db
      .select()
      .from(statistics)
      .where(sql`snapshot_date = ${sevenDaysAgo}`)
      .limit(1);

    const [fourteenDaySnapshot] = await db
      .select()
      .from(statistics)
      .where(sql`snapshot_date = ${fourteenDaysAgo}`)
      .limit(1);

    // Calculate changes
    const changes = {
      sevenDay: {
        users: totalUsers - (sevenDaySnapshot?.totalUsers ?? totalUsers),
        casts: totalCasts - (sevenDaySnapshot?.totalCasts ?? totalCasts),
        collections: totalCollections - (sevenDaySnapshot?.totalCollections ?? totalCollections),
        views: totalViews - (sevenDaySnapshot?.totalViews ?? totalViews),
      },
      fourteenDay: {
        users: totalUsers - (fourteenDaySnapshot?.totalUsers ?? totalUsers),
        casts: totalCasts - (fourteenDaySnapshot?.totalCasts ?? totalCasts),
        collections: totalCollections - (fourteenDaySnapshot?.totalCollections ?? totalCollections),
        views: totalViews - (fourteenDaySnapshot?.totalViews ?? totalViews),
      },
    };

    // Get historical data
    const historicalData = await db
      .select()
      .from(statistics)
      .orderBy(sql`snapshot_date desc`)
      .limit(30);

    res.json({
      totalUsers,
      totalCasts,
      totalCollections,
      totalViews,
      totalLikes,
      totalComments,
      changes,
      historicalData: historicalData.map(snapshot => ({
        date: format(new Date(snapshot.snapshotDate), 'MMM dd'),
        users: snapshot.totalUsers,
        casts: snapshot.totalCasts,
        collections: snapshot.totalCollections,
        views: snapshot.totalViews,
      })).reverse(),
    });
  } catch (error) {
    console.error('Error fetching live statistics:', error);
    res.status(500).send('Failed to fetch statistics');
  }
});

export default router;
