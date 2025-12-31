import { Router } from 'express';
import { db } from '../../db.js';
import { lureSources, sourceApiLogs } from '../../../shared/lure-schema.js';
import { eq, desc, and, gte, sql } from 'drizzle-orm';

const router = Router();

// Get scraper failure notifications for admin dashboard
router.get('/scraper-notifications', async (req, res) => {
  try {
    // Get sources with error status
    const errorSources = await db
      .select()
      .from(lureSources)
      .where(eq(lureSources.status, 'error'));

    // Get recent failure logs (last 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentFailures = await db
      .select({
        id: sourceApiLogs.id,
        sourceId: sourceApiLogs.sourceId,
        endpoint: sourceApiLogs.endpoint,
        errorMessage: sourceApiLogs.errorMessage,
        createdAt: sourceApiLogs.createdAt,
        sourceName: lureSources.name
      })
      .from(sourceApiLogs)
      .leftJoin(lureSources, eq(sourceApiLogs.sourceId, lureSources.id))
      .where(and(
        gte(sourceApiLogs.createdAt, oneDayAgo),
        eq(sourceApiLogs.errorMessage, sourceApiLogs.errorMessage) // Ensure errorMessage is not null
      ))
      .orderBy(desc(sourceApiLogs.createdAt))
      .limit(10);

    // Get sources with low success rates
    const lowSuccessSources = await db
      .select()
      .from(lureSources)
      .where(and(
        eq(lureSources.isEnabled, true),
        sql`${lureSources.successRate} < 50`
      ));

    const notifications = [];

    // Add error status notifications
    errorSources.forEach(source => {
      notifications.push({
        id: `error-${source.id}`,
        type: 'error',
        title: 'Scraper Error',
        message: `${source.name} scraper is in error state and needs attention`,
        source: source.name,
        timestamp: source.updatedAt,
        actionRequired: true
      });
    });

    // Add recent failure notifications
    recentFailures.forEach(failure => {
      notifications.push({
        id: `failure-${failure.id}`,
        type: 'warning',
        title: 'Scraper Failure',
        message: `${failure.sourceName}: ${failure.errorMessage}`,
        source: failure.sourceName,
        timestamp: failure.createdAt,
        actionRequired: true
      });
    });

    // Add low success rate notifications
    lowSuccessSources.forEach(source => {
      notifications.push({
        id: `low-success-${source.id}`,
        type: 'warning',
        title: 'Low Success Rate',
        message: `${source.name} has a success rate below 50% (${source.successRate}%)`,
        source: source.name,
        timestamp: source.updatedAt,
        actionRequired: false
      });
    });

    // Sort by timestamp (most recent first)
    notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    res.json({
      success: true,
      notifications: notifications.slice(0, 20) // Limit to 20 most recent
    });

  } catch (error) {
    console.error('Error fetching scraper notifications:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch scraper notifications'
    });
  }
});

// Mark notification as read (for future use)
router.post('/scraper-notifications/:id/read', async (req, res) => {
  // For now, just return success since we're not storing read status
  res.json({ success: true });
});

export default router;