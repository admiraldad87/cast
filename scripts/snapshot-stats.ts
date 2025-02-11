
import { db } from '../db';
import { statistics, users, casts, collections, comments } from '../db/schema';
import { sql } from 'drizzle-orm';
import { format } from 'date-fns';

async function takeSnapshot() {
  const now = new Date();
  const snapshotDate = format(now, 'yyyy-MM-dd');

  // Get total users
  const [{ count: totalUsers }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(users);

  // Get total casts
  const [{ count: totalCasts }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(casts);

  // Get total collections
  const [{ count: totalCollections }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(collections);

  // Get total views (from metadata)
  const [{ sum: totalViews }] = await db
    .select({ sum: sql<number>`coalesce(sum((metadata->>'views')::int), 0)` })
    .from(casts);

  // Get total likes
  const [{ sum: totalLikes }] = await db
    .select({ sum: sql<number>`coalesce(sum(likes), 0)` })
    .from(casts);

  // Get total comments
  const [{ count: totalComments }] = await db
    .select({ count: sql<number>`count(*)` })
    .from(comments);

  // Get active users in last 24h
  const [{ count: activeUsers24h }] = await db
    .select({ count: sql<number>`count(distinct user_id)` })
    .from(sql`(
      SELECT user_id FROM casts WHERE created_at > NOW() - INTERVAL '24 hours'
      UNION
      SELECT user_id FROM comments WHERE created_at > NOW() - INTERVAL '24 hours'
      UNION
      SELECT user_id FROM collections WHERE created_at > NOW() - INTERVAL '24 hours'
    ) as active_users`);

  // Additional metadata for extensibility
  const metadata = {
    categoryBreakdown: await db
      .select({
        categoryId: casts.categoryId,
        count: sql<number>`count(*)`,
      })
      .from(casts)
      .groupBy(casts.categoryId),
    // Add more metadata as needed
  };

  // Insert snapshot
  await db.insert(statistics).values({
    snapshotDate,
    timestamp: now,
    totalUsers,
    totalCasts,
    totalCollections,
    totalViews,
    totalLikes,
    totalComments,
    activeUsers24h,
    metadata,
  });

  console.log(`Snapshot taken for ${snapshotDate}`);
}

// Run if called directly
if (require.main === module) {
  takeSnapshot()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Snapshot failed:', error);
      process.exit(1);
    });
}

export { takeSnapshot };
