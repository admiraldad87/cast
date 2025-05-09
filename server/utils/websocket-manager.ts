import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { db } from '../db';
import { users } from '@shared/schema';
import { notifications } from '@db/schema';
import { eq } from 'drizzle-orm';

// Map of user IDs to their active WebSocket connections
const userConnections: Map<number, Set<WebSocket>> = new Map();

// Initialize WebSocket server
export function initializeWebSocketServer(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws' });

  console.log('WebSocket server initialized');

  wss.on('connection', async (ws, req) => {
    console.log('New WebSocket connection established');
    
    // Extract user ID from the connection
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const token = url.searchParams.get('token');
    
    if (!token) {
      console.log('WebSocket connection rejected: No token provided');
      ws.close(1008, 'Authentication required');
      return;
    }
    
    // Validate the token and get the user ID
    try {
      const userId = await validateToken(token);
      if (!userId) {
        console.log('WebSocket connection rejected: Invalid token');
        ws.close(1008, 'Invalid authentication');
        return;
      }
      
      // Store the connection
      if (!userConnections.has(userId)) {
        userConnections.set(userId, new Set());
      }
      userConnections.get(userId)?.add(ws);
      
      console.log(`User ${userId} connected to WebSocket`);
      
      // Send a welcome message
      ws.send(JSON.stringify({
        type: 'connected',
        message: 'Successfully connected to OurCasts notification system',
        timestamp: new Date().toISOString()
      }));
      
      // Set up ping/pong to keep the connection alive
      const pingInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'ping',
            timestamp: new Date().toISOString()
          }));
        }
      }, 30000); // Every 30 seconds
      
      // Handle messages from the client
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message.toString());
          
          // Handle pong responses
          if (data.type === 'pong') {
            console.log(`Received pong from user ${userId} at ${data.timestamp}`);
            return;
          }
          
          console.log(`Received message from user ${userId}:`, data);
          
          // Handle other message types here
        } catch (error) {
          console.error('Error handling WebSocket message:', error);
        }
      });
      
      // Handle connection close
      ws.on('close', () => {
        console.log(`User ${userId} disconnected from WebSocket`);
        
        // Remove the connection
        userConnections.get(userId)?.delete(ws);
        if (userConnections.get(userId)?.size === 0) {
          userConnections.delete(userId);
        }
        
        // Clear the ping interval
        clearInterval(pingInterval);
      });
      
    } catch (error) {
      console.error('WebSocket authentication error:', error);
      ws.close(1011, 'Server error during authentication');
    }
  });

  return wss;
}

// Send a push notification to a specific user
export function sendPushNotification(userId: number, notification: any): boolean {
  const connections = userConnections.get(userId);
  
  if (!connections || connections.size === 0) {
    console.log(`No active connections for user ${userId}`);
    
    // Store notification for delivery when user connects
    storeNotificationForLaterDelivery(userId, notification);
    return false;
  }
  
  const message = JSON.stringify({
    ...notification,
    timestamp: new Date().toISOString()
  });
  
  let successCount = 0;
  
  // Send to all connections for this user
  connections.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
      successCount++;
    }
  });
  
  console.log(`Push notification sent to ${successCount}/${connections.size} connections for user ${userId}`);
  
  return successCount > 0;
}

// Store a notification for later delivery
async function storeNotificationForLaterDelivery(userId: number, notification: any): Promise<void> {
  try {
    // Check if notifications table exists
    if (!notifications) {
      console.warn('Notifications table not defined in schema, notification will not be stored');
      return;
    }
    
    // Store the notification
    await db.insert(notifications).values({
      userId, 
      type: notification.type,
      message: notification.message,
      metadata: notification.data || notification.metadata,
      isRead: false,
      createdAt: new Date()
    });
    
    console.log(`Notification stored for later delivery to user ${userId}`);
  } catch (error) {
    console.error('Error storing notification for later delivery:', error);
  }
}

// Validate a token and return the user ID
async function validateToken(token: string): Promise<number | null> {
  try {
    // In a real implementation, validate JWT token
    // For now, we'll just parse the user ID from the token
    // NOTE: Replace this with proper JWT validation
    
    // This is for demonstration only
    // In production, use proper token validation with JWT
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) return null;
    
    try {
      const payload = JSON.parse(Buffer.from(tokenParts[1], 'base64').toString());
      const userId = payload.id || payload.sub;
      
      if (!userId) return null;
      
      // Validate the user exists
      const [user] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId));
      
      return user ? user.id : null;
    } catch {
      return null;
    }
  } catch (error) {
    console.error('Token validation error:', error);
    return null;
  }
}

// Broadcast a notification to all connected users
export function broadcastNotification(notification: any, excludeUserIds: number[] = []): number {
  let recipientCount = 0;
  
  userConnections.forEach((connections, userId) => {
    if (excludeUserIds.includes(userId)) return;
    
    const message = JSON.stringify({
      ...notification,
      isBroadcast: true,
      timestamp: new Date().toISOString()
    });
    
    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
        recipientCount++;
      }
    });
  });
  
  return recipientCount;
}

// Now importing users from shared/schema and notifications from db/schema