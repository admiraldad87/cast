import { db } from '../db-fixed';
import { sendPushNotification, sendBulkPushNotifications } from '../routes/push-notifications.js';

// Weather alert push notification service
export const sendWeatherAlertNotification = async (
  alertData: {
    event: string;
    state: string;
    areas: string[];
    severity: string;
    description: string;
  }
) => {
  try {
    // Get users who have favorited creeks in the affected state and have weather alerts enabled
    const result = await db.execute(`
      SELECT DISTINCT cf.user_id
      FROM creek_favorites cf
      JOIN creeks c ON cf.creek_id = c.id
      JOIN push_subscriptions ps ON cf.user_id = ps.user_id
      WHERE c.state_code = $1 
        AND ps.preferences ->> 'weatherAlerts' = 'true'
    `, [alertData.state]);

    if (result.rows.length === 0) {
      console.log(`No users to notify for weather alerts in ${alertData.state}`);
      return { sent: 0, errors: [] };
    }

    const userIds = result.rows.map(row => row.user_id);
    
    const title = `⚠️ ${alertData.event} - ${alertData.state}`;
    const body = alertData.areas.length > 3 
      ? `${alertData.areas.slice(0, 2).join(', ')} and ${alertData.areas.length - 2} more areas affected`
      : alertData.areas.join(', ');

    const notificationResult = await sendBulkPushNotifications(
      userIds,
      title,
      body,
      {
        tag: `weather-alert-${alertData.state}`,
        icon: '/favicon.ico',
        url: `/weather?state=${alertData.state}`,
        requireInteraction: alertData.severity === 'Severe' || alertData.severity === 'Extreme',
        notificationType: 'weatherAlerts',
        data: {
          alertType: 'weather',
          state: alertData.state,
          event: alertData.event,
          severity: alertData.severity
        }
      }
    );

    console.log(`Weather alert notification sent to ${notificationResult.totalSent} users for ${alertData.state}`);
    return notificationResult;
  } catch (error) {
    console.error('Weather alert notification error:', error);
    return { sent: 0, errors: [error.message] };
  }
};

// Creek report notification service
export const sendCreekReportNotification = async (
  reportData: {
    creekId: number;
    creekName: string;
    reporterUsername: string;
    reportTitle: string;
  }
) => {
  try {
    // Get users who have favorited this creek and have creek reports enabled
    const result = await db.execute(`
      SELECT DISTINCT cf.user_id
      FROM creek_favorites cf
      JOIN push_subscriptions ps ON cf.user_id = ps.user_id
      WHERE cf.creek_id = $1 
        AND ps.preferences ->> 'creekReports' = 'true'
        AND cf.user_id != (
          SELECT id FROM users WHERE username = $2 LIMIT 1
        )
    `, [reportData.creekId, reportData.reporterUsername]);

    if (result.rows.length === 0) {
      console.log(`No users to notify for creek report on ${reportData.creekName}`);
      return { sent: 0, errors: [] };
    }

    const userIds = result.rows.map(row => row.user_id);
    
    const title = `🎣 New Report: ${reportData.creekName}`;
    const body = `${reportData.reporterUsername}: ${reportData.reportTitle}`;

    const notificationResult = await sendBulkPushNotifications(
      userIds,
      title,
      body,
      {
        tag: `creek-report-${reportData.creekId}`,
        icon: '/favicon.ico',
        url: `/creeks/${reportData.creekId}`,
        notificationType: 'creekReports',
        data: {
          alertType: 'creekReport',
          creekId: reportData.creekId,
          creekName: reportData.creekName,
          reporterUsername: reportData.reporterUsername
        }
      }
    );

    console.log(`Creek report notification sent to ${notificationResult.totalSent} users for ${reportData.creekName}`);
    return notificationResult;
  } catch (error) {
    console.error('Creek report notification error:', error);
    return { sent: 0, errors: [error.message] };
  }
};

// Social notification service (likes, comments, follows)
export const sendSocialNotification = async (
  targetUserId: number,
  notificationData: {
    type: 'like' | 'comment' | 'follow' | 'mention';
    actorUsername: string;
    contentTitle?: string;
    contentType?: 'cast' | 'collection' | 'profile';
    contentId?: number;
  }
) => {
  try {
    let title = '';
    let body = '';
    let url = '/';

    switch (notificationData.type) {
      case 'like':
        title = '👍 New Like';
        body = `${notificationData.actorUsername} liked your ${notificationData.contentType}: ${notificationData.contentTitle}`;
        url = `/${notificationData.contentType}s/${notificationData.contentId}`;
        break;
      case 'comment':
        title = '💬 New Comment';
        body = `${notificationData.actorUsername} commented on your ${notificationData.contentType}: ${notificationData.contentTitle}`;
        url = `/${notificationData.contentType}s/${notificationData.contentId}`;
        break;
      case 'follow':
        title = '👥 New Follower';
        body = `${notificationData.actorUsername} started following you`;
        url = `/creator/${notificationData.actorUsername}`;
        break;
      case 'mention':
        title = '📢 You were mentioned';
        body = `${notificationData.actorUsername} mentioned you in ${notificationData.contentType}: ${notificationData.contentTitle}`;
        url = `/${notificationData.contentType}s/${notificationData.contentId}`;
        break;
    }

    const notificationResult = await sendPushNotification(
      targetUserId,
      title,
      body,
      {
        tag: `social-${notificationData.type}-${Date.now()}`,
        icon: '/favicon.ico',
        url,
        notificationType: 'socialUpdates',
        data: {
          alertType: 'social',
          socialType: notificationData.type,
          actorUsername: notificationData.actorUsername,
          contentType: notificationData.contentType,
          contentId: notificationData.contentId
        }
      }
    );

    console.log(`Social notification (${notificationData.type}) sent to user ${targetUserId}`);
    return notificationResult;
  } catch (error) {
    console.error('Social notification error:', error);
    return { sent: 0, errors: [error.message] };
  }
};

// General notification service
export const sendGeneralNotification = async (
  userIds: number[],
  title: string,
  body: string,
  url: string = '/'
) => {
  try {
    const notificationResult = await sendBulkPushNotifications(
      userIds,
      title,
      body,
      {
        tag: `general-${Date.now()}`,
        icon: '/favicon.ico',
        url,
        notificationType: 'generalNotifications',
        data: {
          alertType: 'general'
        }
      }
    );

    console.log(`General notification sent to ${notificationResult.totalSent} users`);
    return notificationResult;
  } catch (error) {
    console.error('General notification error:', error);
    return { sent: 0, errors: [error.message] };
  }
};