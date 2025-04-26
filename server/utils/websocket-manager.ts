import { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { users } from '@shared/schema';
import { db } from '../db';
import { eq } from 'drizzle-orm';
import { logger } from './logger';
import { smsService } from '../services/sms-service';

// Define the client connection type
interface ClientConnection {
  socket: WebSocket;
  userId: number;
  deviceToken?: string;
  deviceType?: string;
  lastActivity: Date;
}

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

// Note: Creek-specific notifications are commented out for now
// We need to update the schema imports before implementing these functions
/**
 * Helper function to implement the creek notifications
 * This is a placeholder for the implementation that will be added once the schema is updated
 */
export async function sendCreekUpdateNotifications(
  creekId: number, 
  updateType: string, 
  oldValue: string | number | null, 
  newValue: string | number
): Promise<number> {
  // This is a placeholder implementation
  logger.info(`Would send notification for creek ${creekId} update: ${updateType} from ${oldValue} to ${newValue}`);
  return 0;
}

/**
 * Helper function for creek favorite notifications
 * This is a placeholder for the implementation that will be added once the schema is updated
 */
export async function sendCreekFavoriteAddedNotification(userId: number, creekId: number): Promise<boolean> {
  // This is a placeholder implementation
  logger.info(`Would send notification to user ${userId} about adding creek ${creekId} to favorites`);
  return false;
}