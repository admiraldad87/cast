import { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { notifications, creeks, creekFavorites, users } from '../../db/schema';
import { db } from '../../db';
import { eq, and } from 'drizzle-orm';
import { logger } from './logger';
import { sendCreekUpdateSMS, sendSMS } from '../services/sms-service';

// Type for client connection information
interface ClientConnection {
  socket: WebSocket;
  userId: number;
  deviceToken?: string;
  deviceType?: 'ios' | 'android' | 'web';
  lastActivity: Date;
}

// Map to store active client connections
const clients: Map<WebSocket, ClientConnection> = new Map();

// Track whether we've already initialized the WebSocket server
let isInitialized = false;

// Function to initialize the WebSocket server
export function initializeWebSocketServer(server: Server) {
  // Prevent multiple initializations with the same server
  if (isInitialized) {
    console.log('WebSocket server already initialized, skipping');
    return;
  }
  
  // Create WebSocket server with specific path to avoid conflict with Vite's WebSocket
  const wss = new WebSocketServer({ 
    server, 
    path: '/ws',
    // Explicitly set noServer to false to ensure we handle the upgrade ourselves
    noServer: false 
  });
  
  isInitialized = true;
  console.log('WebSocket server created on path: /ws');

  // Connection event handler
  wss.on('connection', (socket: WebSocket) => {
    console.log('New WebSocket connection established');
    
    // Add client to our map with temporary information
    clients.set(socket, {
      socket,
      userId: -1,  // Unauthenticated initially
      lastActivity: new Date()
    });

    // Message event handler
    socket.on('message', (message: string) => {
      try {
        const data = JSON.parse(message.toString());
        console.log('Received message:', data);
        
        // Handle authentication message
        if (data.type === 'auth') {
          if (data.userId) {
            const clientInfo = clients.get(socket);
            if (clientInfo) {
              // Update client information with the authenticated user ID
              clientInfo.userId = data.userId;
              clientInfo.deviceToken = data.deviceToken;
              clientInfo.deviceType = data.deviceType;
              clientInfo.lastActivity = new Date();
              
              console.log(`Client authenticated: User ID ${data.userId}, Device: ${data.deviceType || 'web'}`);
              
              // Send confirmation back to the client
              socket.send(JSON.stringify({
                type: 'auth_success',
                message: 'Authentication successful',
                userId: data.userId
              }));
            }
          }
        }
        // Handle ping message to keep connection alive
        else if (data.type === 'ping') {
          const clientInfo = clients.get(socket);
          if (clientInfo) {
            clientInfo.lastActivity = new Date();
            socket.send(JSON.stringify({
              type: 'pong',
              timestamp: new Date().toISOString()
            }));
          }
        }
        // Handle device registration
        else if (data.type === 'register_device') {
          const clientInfo = clients.get(socket);
          if (clientInfo && data.deviceToken) {
            clientInfo.deviceToken = data.deviceToken;
            clientInfo.deviceType = data.deviceType;
            console.log(`Device registered: ${data.deviceType}, token: ${data.deviceToken.substring(0, 10)}...`);
            
            socket.send(JSON.stringify({
              type: 'device_registered',
              message: 'Device registration successful'
            }));
          }
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    });

    // Close event handler
    socket.on('close', () => {
      console.log('WebSocket connection closed');
      // Remove client from our map
      clients.delete(socket);
    });

    // Error event handler
    socket.on('error', (error) => {
      console.error('WebSocket error:', error);
      // Remove client from our map
      clients.delete(socket);
    });
  });

  // Set up periodic cleanup of inactive connections
  setInterval(() => {
    const now = new Date();
    const maxInactivityMinutes = 30; // 30 minutes

    clients.forEach((clientInfo, socket) => {
      const inactivityTime = (now.getTime() - clientInfo.lastActivity.getTime()) / (1000 * 60);
      if (inactivityTime > maxInactivityMinutes) {
        console.log(`Closing inactive connection for user ${clientInfo.userId}`);
        socket.terminate();
        clients.delete(socket);
      }
    });
  }, 5 * 60 * 1000); // Check every 5 minutes
}

// Function to send a notification to a specific user
export function sendPushNotification(userId: number, notification: any): boolean {
  let notificationSent = false;
  let mobileTokenFound = false;

  // Find all active connections for this user
  clients.forEach((clientInfo) => {
    if (clientInfo.userId === userId && clientInfo.socket.readyState === WebSocket.OPEN) {
      // Send notification through WebSocket
      clientInfo.socket.send(JSON.stringify({
        type: 'notification',
        notification
      }));
      
      notificationSent = true;
      
      // If this is a mobile device connection with a token, flag it
      if (clientInfo.deviceToken && ['ios', 'android'].includes(clientInfo.deviceType || '')) {
        mobileTokenFound = true;
      }
    }
  });

  // Log notification status
  if (notificationSent) {
    console.log(`Notification sent to user ${userId}${mobileTokenFound ? ' (includes mobile device)' : ''}`);
  } else {
    console.log(`No active connections found for user ${userId}`);
  }

  // Return whether we successfully sent any notifications
  return notificationSent;
}

// Function to broadcast a notification to all connected clients
export function broadcastNotification(notification: any): number {
  let count = 0;
  
  clients.forEach((clientInfo) => {
    // Only send to authenticated users
    if (clientInfo.userId !== -1 && clientInfo.socket.readyState === WebSocket.OPEN) {
      clientInfo.socket.send(JSON.stringify({
        type: 'notification',
        notification
      }));
      count++;
    }
  });
  
  return count;
}

// Creek-specific notifications

/**
 * Sends notifications to users who have favorited a specific creek when it gets updated
 * @param creekId The ID of the creek that was updated
 * @param updateType The type of update (e.g., 'flow', 'height', 'status')
 * @param oldValue Previous value before the update
 * @param newValue New value after the update
 * @returns Number of notifications sent
 */
export async function sendCreekUpdateNotifications(
  creekId: number, 
  updateType: string, 
  oldValue: string | number | null, 
  newValue: string | number
): Promise<number> {
  try {
    // Get creek information
    const creek = await db.query.creeks.findFirst({
      where: eq(creeks.id, creekId),
    });
    
    if (!creek) {
      logger.warn(`Creek ID ${creekId} not found, cannot send update notifications`);
      return 0;
    }
    
    // Get users who have favorited this creek
    const favorites = await db.query.creekFavorites.findMany({
      where: eq(creekFavorites.creekId, creekId),
      with: {
        user: true
      }
    });
    
    if (!favorites || favorites.length === 0) {
      logger.info(`No users have favorited creek ${creek.name} (ID: ${creekId}), no notifications to send`);
      return 0;
    }
    
    logger.info(`Sending update notifications for creek ${creek.name} to ${favorites.length} users`);
    
    let notificationsSent = 0;
    
    // Determine notification message based on update type
    const getUpdateMessage = () => {
      switch (updateType) {
        case 'flow':
          return `Flow updated from ${oldValue || 'unknown'} to ${newValue} cubic feet per second`;
        case 'height':
          return `Water height updated from ${oldValue || 'unknown'} to ${newValue} feet`;
        case 'status':
          return `Status changed from ${oldValue || 'unknown'} to ${newValue}`;
        default:
          return `Creek data has been updated`;
      }
    };
    
    // Create database notifications and send WebSocket notifications
    for (const favorite of favorites) {
      const userId = favorite.userId;
      
      // Create notification in database
      const [notification] = await db.insert(notifications).values({
        userId,
        type: 'creek_update',
        message: `${creek.name}: ${getUpdateMessage()}`,
        isRead: false,
        metadata: {
          creekId,
          creekName: creek.name,
          updateType,
          oldValue,
          newValue,
          timestamp: new Date().toISOString()
        }
      }).returning();
      
      // Send push notification via WebSocket
      const sent = sendPushNotification(userId, notification);
      if (sent) notificationsSent++;
      
      // Check if user has SMS notifications enabled for creek updates
      try {
        // Import userNotificationPreferences from the schema to avoid circular dependencies
        const { userNotificationPreferences } = await import('../../shared/schema');
        
        // Fetch user notification preferences from the database
        const [userPrefs] = await db
          .select()
          .from(userNotificationPreferences)
          .where(eq(userNotificationPreferences.userId, userId));
        
        // Get user phone number if they have SMS notifications enabled
        if (userPrefs && userPrefs.smsNotificationsEnabled && userPrefs.smsCreekUpdates) {
          // Get user with phone information
          const [user] = await db
            .select()
            .from(users)
            .where(eq(users.id, userId));
          
          // Only send SMS if the user has a verified phone number
          if (user && user.phoneNumber && user.phoneVerified) {
            await sendCreekUpdateSMS(
              user.phoneNumber,
              creek.name,
              updateType,
              oldValue,
              newValue
            );
            logger.info(`SMS notification sent to user ${userId} for creek update`);
          }
        }
      } catch (smsError) {
        logger.error(`Error sending SMS notification to user ${userId}:`, smsError);
        // Continue with other users even if SMS fails for one user
      }
    }
    
    logger.info(`Sent ${notificationsSent} creek update notifications via WebSocket`);
    return notificationsSent;
  } catch (error) {
    logger.error('Error sending creek update notifications:', error);
    return 0;
  }
}

/**
 * Sends notification when a creek is newly favorited by a user
 * This is useful for analytics and potential social features
 * @param userId User who favorited the creek
 * @param creekId The creek that was favorited
 */
export async function sendCreekFavoriteNotification(
  userId: number,
  creekId: number
): Promise<boolean> {
  try {
    // Get creek information
    const creek = await db.query.creeks.findFirst({
      where: eq(creeks.id, creekId),
    });
    
    if (!creek) {
      logger.warn(`Creek ID ${creekId} not found, cannot send favorite notification`);
      return false;
    }
    
    // Create notification in database (primarily for admin/analytics)
    const [notification] = await db.insert(notifications).values({
      userId,
      type: 'creek_favorite',
      message: `${creek.name} was added to your favorites`,
      isRead: false,
      metadata: {
        creekId,
        creekName: creek.name,
        timestamp: new Date().toISOString()
      }
    }).returning();
    
    // Send push notification to confirm the action to the user
    const sent = sendPushNotification(userId, notification);
    
    // Also send SMS notification if enabled
    try {
      // Import userNotificationPreferences from the schema to avoid circular dependencies
      const { userNotificationPreferences } = await import('../../shared/schema');
      
      // Fetch user notification preferences
      const [userPrefs] = await db
        .select()
        .from(userNotificationPreferences)
        .where(eq(userNotificationPreferences.userId, userId));
      
      // Check if SMS notifications are enabled for creek favorites
      if (userPrefs && userPrefs.smsNotificationsEnabled && userPrefs.smsFavoriteCreekUpdates) {
        // Get user with phone information
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.id, userId));
        
        // Only send SMS if the user has a verified phone number
        if (user && user.phoneNumber && user.phoneVerified) {
          const message = `OurCasts: You've added ${creek.name} to your favorites. You'll receive SMS notifications when conditions change significantly.`;
          await sendSMS(user.phoneNumber, message);
          logger.info(`SMS notification sent to user ${userId} for new creek favorite`);
        }
      }
    } catch (smsError) {
      logger.error(`Error sending SMS notification to user ${userId} for creek favorite:`, smsError);
      // Continue even if SMS fails
    }
    
    logger.info(`Creek favorite notification ${sent ? 'sent' : 'not sent'} for user ${userId} and creek ${creek.name}`);
    return sent;
  } catch (error) {
    logger.error('Error sending creek favorite notification:', error);
    return false;
  }
}