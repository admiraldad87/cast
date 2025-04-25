import { Server } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { notifications } from '../../db/schema';
import { db } from '../../db';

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