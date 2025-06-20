import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import jwt from 'jsonwebtoken';
import { db } from '../db';
import { notifications } from '@db/schema';
import { eq, and } from 'drizzle-orm';
import { v4 as uuid } from 'uuid';

// Get the JWT secret from environment variables or generate a stable one
const JWT_SECRET = process.env.JWT_SECRET || process.env.REPL_ID || 'fishing-app-jwt-secret';

interface WebSocketClient {
  ws: WebSocket;
  userId: number;
  isAlive: boolean;
}

export interface NotificationPayload {
  userId: number;
  type: string;
  message: string;
  data?: Record<string, any>;
}

// Store active connections
const clients: Map<number, WebSocketClient[]> = new Map();

// Verify JWT token and extract user ID
async function verifyToken(token: string): Promise<{ userId?: number } | null> {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id?: number };
    return decoded && decoded.id ? { userId: decoded.id } : null;
  } catch (error) {
    console.error('JWT verification error:', error);
    return null;
  }
}

// Initialize WebSocket server
export function initializeWebSocketServer(httpServer: Server) {
  // Create WebSocket server on a distinct path to avoid conflicts with Vite's HMR
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  console.log('WebSocket server initialized on path: /ws');
  
  // Handle new connections
  wss.on('connection', (ws: WebSocket) => {
    console.log('New WebSocket connection established');
    
    // Create a temporary client until authenticated
    let client: WebSocketClient | null = null;
    
    // Set up ping-pong heartbeat to detect dead connections
    ws.on('pong', () => {
      if (client) {
        client.isAlive = true;
      }
    });
    
    // Handle messages from clients
    ws.on('message', async (message: string) => {
      try {
        const data = JSON.parse(message);
        
        if (data.type === 'auth') {
          // Handle both authenticated and anonymous connections
          if (data.anonymous || !data.userId) {
            // Anonymous connection - allow but don't add to clients map
            console.log('Anonymous WebSocket connection established');
            ws.send(JSON.stringify({ 
              type: 'auth_success',
              message: 'Anonymous connection established',
              anonymous: true
            }));
            return;
          }
          
          // For authenticated users, verify token if provided
          if (data.token) {
            try {
              // Verify the JWT token
              const payload = await verifyToken(data.token);
              
              if (!payload || !payload.userId) {
                console.log('WebSocket connection: Invalid token, allowing as anonymous');
                ws.send(JSON.stringify({ 
                  type: 'auth_success',
                  message: 'Anonymous connection established',
                  anonymous: true
                }));
                return;
              }
              
              const userId = payload.userId;
              
              // Create authenticated client
              client = { ws, userId, isAlive: true };
              
              // Add to clients map
              if (!clients.has(userId)) {
                clients.set(userId, []);
              }
              clients.get(userId)?.push(client);
              
              console.log(`User ${userId} authenticated via WebSocket`);
              
              // Send acknowledgment
              ws.send(JSON.stringify({ 
                type: 'auth_success',
                message: 'Successfully authenticated',
                userId: userId
              }));
            } catch (error) {
              console.error('WebSocket authentication error:', error);
              // Allow as anonymous on auth error
              ws.send(JSON.stringify({ 
                type: 'auth_success',
                message: 'Anonymous connection established',
                anonymous: true
              }));
            }
          } else {
            // No token provided but userId exists - treat as anonymous
            console.log('WebSocket connection: No token provided, allowing as anonymous');
            ws.send(JSON.stringify({ 
              type: 'auth_success',
              message: 'Anonymous connection established',
              anonymous: true
            }));
          }
        } else if (data.type === 'mark_read') {
          // Mark notification as read
          if (!client) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }
          
          if (data.id) {
            // Update notification read status in database
            await db.update(notifications)
              .set({ isRead: true })
              .where(and(
                eq(notifications.id, data.id),
                eq(notifications.userId, client!.userId)
              ));
            
            ws.send(JSON.stringify({ 
              type: 'read_success',
              message: 'Notification marked as read'
            }));
          }
        } else if (data.type === 'mark_all_read') {
          // Mark all notifications as read
          if (!client) {
            ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
            return;
          }
          
          // Update all user's notifications to read in database
          await db.update(notifications)
            .set({ isRead: true })
            .where(eq(notifications.userId, client!.userId));
          
          ws.send(JSON.stringify({ 
            type: 'read_all_success',
            message: 'All notifications marked as read'
          }));
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });
    
    // Handle disconnection
    ws.on('close', () => {
      if (client) {
        // Remove client from list
        const userClients = clients.get(client.userId);
        if (userClients) {
          const index = userClients.findIndex(c => c.ws === ws);
          if (index !== -1) {
            userClients.splice(index, 1);
          }
          
          // If no more clients for this user, remove the entry
          if (userClients.length === 0) {
            clients.delete(client.userId);
          }
        }
        console.log(`User ${client.userId} disconnected from WebSocket`);
      } else {
        console.log('Unauthenticated client disconnected from WebSocket');
      }
    });
    
    // Handle errors
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });
  
  // Set up interval to ping clients and clean up dead connections
  const interval = setInterval(() => {
    wss.clients.forEach((ws) => {
      // Find the client for this WebSocket
      let foundClient: WebSocketClient | undefined;
      
      for (const [userId, userClients] of Array.from(clients.entries())) {
        const clientIndex = userClients.findIndex(c => c.ws === ws);
        if (clientIndex !== -1) {
          foundClient = userClients[clientIndex];
          break;
        }
      }
      
      if (foundClient) {
        if (foundClient.isAlive === false) {
          // Connection is dead, terminate it
          foundClient.ws.terminate();
          return;
        }
        
        // Mark as not alive, will be marked alive again when pong is received
        foundClient.isAlive = false;
        
        // Send ping
        foundClient.ws.ping();
      }
    });
  }, 30000); // Check every 30 seconds
  
  // Clean up interval when WebSocket server closes
  wss.on('close', () => {
    clearInterval(interval);
  });
  
  return wss;
}

// Send notification to a specific user
export async function sendPushNotification(userId: number, data: Record<string, any>): Promise<boolean> {
  try {
    const { type = 'system', message, timestamp, ...otherData } = data;
    
    // Store notification in database
    const [notification] = await db
      .insert(notifications)
      .values({
        userId,
        type,
        message,
        createdAt: new Date(),
        isRead: false,
        metadata: data
      })
      .returning();
    
    // Check if user has active WebSocket connections
    const userClients = clients.get(userId);
    
    if (userClients && userClients.length > 0) {
      // Prepare notification payload
      const notificationPayload = {
        type: 'notification',
        notification: {
          id: notification.id,
          type: notification.type,
          message: notification.message,
          isRead: notification.isRead,
          createdAt: notification.createdAt,
          data: otherData
        }
      };
      
      // Send to all user's connected clients
      userClients.forEach(client => {
        if (client.ws.readyState === WebSocket.OPEN) {
          client.ws.send(JSON.stringify(notificationPayload));
        }
      });
      
      console.log(`Notification sent to user ${userId} (${userClients.length} connections)`);
      return true;
    } else {
      console.log(`Notification stored for user ${userId} (no active connections)`);
      return true; // Still successful since we stored in database
    }
  } catch (error) {
    console.error('Error sending push notification:', error);
    return false;
  }
}

// Broadcast notification to all connected users
export async function broadcastNotification(data: { type: string, message: string, data?: Record<string, any> }): Promise<number> {
  try {
    let notificationCount = 0;
    
    // For each user with active connections
    for (const [userId, userClients] of Array.from(clients.entries())) {
      if (userClients.length > 0) {
        // Store notification in database
        const [notification] = await db
          .insert(notifications)
          .values({
            userId,
            type: data.type || 'system',
            message: data.message,
            createdAt: new Date(),
            isRead: false,
            metadata: data.data || null
          })
          .returning();
        
        // Prepare notification payload
        const notificationPayload = {
          type: 'notification',
          notification: {
            id: notification.id,
            type: notification.type,
            message: notification.message,
            isRead: notification.isRead,
            createdAt: notification.createdAt,
            data: data.data
          }
        };
        
        // Send to all user's connected clients
        userClients.forEach(client => {
          if (client.ws.readyState === WebSocket.OPEN) {
            client.ws.send(JSON.stringify(notificationPayload));
          }
        });
        
        notificationCount++;
      }
    }
    
    console.log(`Broadcast notification sent to ${notificationCount} users`);
    return notificationCount;
  } catch (error) {
    console.error('Error broadcasting notification:', error);
    return 0;
  }
}