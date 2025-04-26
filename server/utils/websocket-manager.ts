import { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { notifications, creeks, users } from '@db/schema';
import { creekFavorites } from '@db/schema';
import { db } from '../db';
import { eq, and } from 'drizzle-orm';
import { logger } from './logger';
import { smsService } from '../services/sms-service';

// Singleton WebSocketManager class
export class WebSocketManager {
  private static instance: WebSocketManager;
  private wss: WebSocketServer | null = null;
  private clients: Map<WebSocket, ClientConnection> = new Map();
  private isInitialized: boolean = false;

  private constructor() {
    // Private constructor to prevent direct instantiation
  }

  public static getInstance(): WebSocketManager {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager();
    }
    return WebSocketManager.instance;
  }

  public initialize(server: Server): void {
    if (this.isInitialized) {
      logger.info('WebSocket server already initialized, skipping');
      return;
    }

    // Create WebSocket server with specific path to avoid conflict with Vite's WebSocket
    this.wss = new WebSocketServer({ 
      server, 
      path: '/ws',
      // Explicitly set noServer to false to ensure we handle the upgrade ourselves
      noServer: false 
    });
    
    this.isInitialized = true;
    logger.info('WebSocket server created on path: /ws');

    this.setupEventHandlers();
    this.startInactivityCleanup();
  }

  private setupEventHandlers(): void {
    if (!this.wss) return;

    this.wss.on('connection', (socket: WebSocket) => {
      logger.info('New WebSocket connection established');
      
      // Add client to our map with temporary information
      this.clients.set(socket, {
        socket,
        userId: -1,  // Unauthenticated initially
        lastActivity: new Date()
      });

      // Message event handler
      socket.on('message', (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          logger.info('Received message:', data);
          
          // Handle authentication message
          if (data.type === 'auth') {
            if (data.userId) {
              const clientInfo = this.clients.get(socket);
              if (clientInfo) {
                // Update client information with the authenticated user ID
                clientInfo.userId = data.userId;
                clientInfo.deviceToken = data.deviceToken;
                clientInfo.deviceType = data.deviceType;
                clientInfo.lastActivity = new Date();
                
                logger.info(`Client authenticated: User ID ${data.userId}, Device: ${data.deviceType || 'web'}`);
                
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
            const clientInfo = this.clients.get(socket);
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
            const clientInfo = this.clients.get(socket);
            if (clientInfo && data.deviceToken) {
              clientInfo.deviceToken = data.deviceToken;
              clientInfo.deviceType = data.deviceType;
              logger.info(`Device registered: ${data.deviceType}, token: ${data.deviceToken.substring(0, 10)}...`);
              
              socket.send(JSON.stringify({
                type: 'device_registered',
                message: 'Device registration successful'
              }));
            }
          }
        } catch (error) {
          logger.error('Error processing WebSocket message:', error);
        }
      });

      // Close event handler
      socket.on('close', () => {
        logger.info('WebSocket connection closed');
        // Remove client from our map
        this.clients.delete(socket);
      });

      // Error event handler
      socket.on('error', (error) => {
        logger.error('WebSocket error:', error);
        // Remove client from our map
        this.clients.delete(socket);
      });
    });
  }

  private startInactivityCleanup(): void {
    // Set up periodic cleanup of inactive connections
    setInterval(() => {
      const now = new Date();
      const maxInactivityMinutes = 30; // 30 minutes

      this.clients.forEach((clientInfo, socket) => {
        const inactivityTime = (now.getTime() - clientInfo.lastActivity.getTime()) / (1000 * 60);
        if (inactivityTime > maxInactivityMinutes) {
          logger.info(`Closing inactive connection for user ${clientInfo.userId}`);
          socket.terminate();
          this.clients.delete(socket);
        }
      });
    }, 5 * 60 * 1000); // Check every 5 minutes
  }

  public sendMessageToUser(userId: number, message: any): boolean {
    let messageSent = false;
    let mobileTokenFound = false;

    // Find all active connections for this user
    this.clients.forEach((clientInfo) => {
      if (clientInfo.userId === userId && clientInfo.socket.readyState === WebSocket.OPEN) {
        // Send notification through WebSocket
        clientInfo.socket.send(JSON.stringify(message));
        
        messageSent = true;
        
        // If this is a mobile device connection with a token, flag it
        if (clientInfo.deviceToken && ['ios', 'android'].includes(clientInfo.deviceType || '')) {
          mobileTokenFound = true;
        }
      }
    });

    // Log notification status
    if (messageSent) {
      logger.info(`Message sent to user ${userId}${mobileTokenFound ? ' (includes mobile device)' : ''}`);
    } else {
      logger.info(`No active connections found for user ${userId}`);
    }

    // Return whether we successfully sent any notifications
    return messageSent;
  }

  public broadcastMessage(message: any): number {
    let count = 0;
    
    this.clients.forEach((clientInfo) => {
      // Only send to authenticated users
      if (clientInfo.userId !== -1 && clientInfo.socket.readyState === WebSocket.OPEN) {
        clientInfo.socket.send(JSON.stringify(message));
        count++;
      }
    });
    
    return count;
  }
}

/**
 * Initialize the WebSocket server with the HTTP server
 * This is an adapter function to keep compatibility with existing code
 */
export function initializeWebSocketServer(server: Server) {
  const manager = WebSocketManager.getInstance();
  manager.initialize(server);
}

/**
 * Send a push notification to a specific user
 * This is an adapter function to keep compatibility with existing code
 */
export function sendPushNotification(userId: number, notification: any): boolean {
  const manager = WebSocketManager.getInstance();
  return manager.sendMessageToUser(userId, {
    type: 'notification',
    notification
  });
}

/**
 * Broadcast a notification to all connected clients
 * This is an adapter function to keep compatibility with existing code
 */
export function broadcastNotification(notification: any): number {
  const manager = WebSocketManager.getInstance();
  return manager.broadcastMessage({
    type: 'notification',
    notification
  });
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
        // Import the notification service to handle preference checking
        const { notificationService } = await import('../services/notification-service');
        
        // Get user phone details directly from the database
        // Without user preference tables, we'll just check if they have a verified phone number
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.id, userId))
          .where(eq(users.phoneVerified, true));
        
        // Assume all users with verified phone numbers get creek update SMS notifications
        // We'll implement proper preference tables later
        if (user && user.phoneNumber) {
          // Get user phone number (only returns if verified)
          const [user] = await db
            .select({ phoneNumber: users.phoneNumber })
            .from(users)
            .where(eq(users.id, userId))
            .where(eq(users.phoneVerified, true));
            
          const phoneNumber = user?.phoneNumber;
          
          // Only send SMS if we have a valid phone number
          if (phoneNumber) {
            // Format Creek SMS message
            const creekMessage = `${creek.name}: ${getUpdateMessage()}`;
            await smsService.sendSms(phoneNumber, creekMessage);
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
      // Import the notification service to handle preference checking
      const { notificationService } = await import('../services/notification-service');
      
      // Get user preferences directly from the database
      const [userPrefs] = await db
        .select()
        .from(userNotificationPreferences)
        .where(eq(userNotificationPreferences.userId, userId));
      
      // Check if SMS notifications are enabled for creek favorites
      if (userPrefs && userPrefs.smsNotificationsEnabled && userPrefs.smsFavoriteCreekUpdates) {
        // Get user phone number (only returns if verified)
        const [user] = await db
          .select({ phoneNumber: users.phoneNumber })
          .from(users)
          .where(eq(users.id, userId))
          .where(eq(users.phoneVerified, true));
          
        const phoneNumber = user?.phoneNumber;
        
        // Only send SMS if we have a valid phone number
        if (phoneNumber) {
          const message = `OurCasts: You've added ${creek.name} to your favorites. You'll receive SMS notifications when conditions change significantly.`;
          await smsService.sendSms(phoneNumber, message);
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