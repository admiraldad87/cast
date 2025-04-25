import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import { log } from '../vite';

// Define types for our WebSocket connections
type UserConnection = {
  userId: number;
  socket: WebSocket;
  connectionId: string;
  deviceToken?: string;
};

/**
 * WebSocketManager handles all real-time communication between the server and clients
 * It maintains a mapping of user IDs to active WebSocket connections
 * This allows us to send notifications to specific users or broadcast to all users
 */
class WebSocketManager {
  private wss: WebSocketServer | null = null;
  private connections: Map<number, UserConnection[]> = new Map();
  private connectionIds: Map<string, UserConnection> = new Map();

  /**
   * Initialize the WebSocket server
   * @param server HTTP server instance to attach WebSocket server to
   */
  initialize(server: Server): void {
    // Create WebSocket server on a specific path to avoid conflicts with Vite HMR
    this.wss = new WebSocketServer({ 
      server, 
      path: '/ws' 
    });

    this.wss.on('connection', (socket: WebSocket, request) => {
      const connectionId = this.generateConnectionId();
      
      log(`New WebSocket connection established: ${connectionId}`, 'websocket');
      
      // Wait for the client to authenticate with their user ID
      socket.on('message', (message: string) => {
        try {
          const data = JSON.parse(message.toString());
          
          // Handle authentication message
          if (data.type === 'auth') {
            const userId = parseInt(data.userId);
            const deviceToken = data.deviceToken; // Optional device token for mobile push notifications
            
            if (isNaN(userId) || userId <= 0) {
              this.sendError(socket, 'Invalid user ID');
              return;
            }
            
            // Register this connection for the user
            this.registerConnection(userId, socket, connectionId, deviceToken);
            
            // Acknowledge successful connection
            this.sendToSocket(socket, {
              type: 'auth_success',
              message: 'Authentication successful'
            });
            
            log(`User ${userId} authenticated on WebSocket ${connectionId}`, 'websocket');
          }
        } catch (error) {
          log(`Error handling WebSocket message: ${error}`, 'websocket');
          this.sendError(socket, 'Invalid message format');
        }
      });
      
      // Handle disconnection
      socket.on('close', () => {
        this.removeConnection(connectionId);
        log(`WebSocket connection closed: ${connectionId}`, 'websocket');
      });
      
      // Handle connection errors
      socket.on('error', (error) => {
        log(`WebSocket error on ${connectionId}: ${error}`, 'websocket');
        this.removeConnection(connectionId);
      });
    });
    
    log('WebSocket server initialized', 'websocket');
  }
  
  /**
   * Register a new connection for a user
   */
  private registerConnection(
    userId: number, 
    socket: WebSocket, 
    connectionId: string,
    deviceToken?: string
  ): void {
    const userConnection: UserConnection = {
      userId,
      socket,
      connectionId,
      deviceToken
    };
    
    // Add to connections map (grouped by user ID)
    if (!this.connections.has(userId)) {
      this.connections.set(userId, []);
    }
    this.connections.get(userId)?.push(userConnection);
    
    // Add to connectionIds map for quick lookup
    this.connectionIds.set(connectionId, userConnection);
  }
  
  /**
   * Remove a connection when it's closed
   */
  private removeConnection(connectionId: string): void {
    const connection = this.connectionIds.get(connectionId);
    if (connection) {
      const { userId } = connection;
      
      // Remove from user's connections list
      const userConnections = this.connections.get(userId);
      if (userConnections) {
        const index = userConnections.findIndex(conn => conn.connectionId === connectionId);
        if (index !== -1) {
          userConnections.splice(index, 1);
        }
        
        // If no more connections for this user, remove the user entry
        if (userConnections.length === 0) {
          this.connections.delete(userId);
        }
      }
      
      // Remove from connectionIds map
      this.connectionIds.delete(connectionId);
    }
  }
  
  /**
   * Send a notification to a specific user
   * @param userId The user ID to send the notification to
   * @param data The notification data to send
   */
  sendToUser(userId: number, data: any): void {
    const userConnections = this.connections.get(userId);
    if (!userConnections || userConnections.length === 0) {
      log(`No active connections for user ${userId}`, 'websocket');
      return;
    }
    
    log(`Sending notification to user ${userId} (${userConnections.length} connections)`, 'websocket');
    
    // Send to all active connections for this user
    for (const connection of userConnections) {
      this.sendToSocket(connection.socket, data);
    }
  }
  
  /**
   * Send a notification to all connected users
   * @param data The notification data to send
   */
  broadcast(data: any): void {
    const totalConnections = Array.from(this.connections.values())
      .reduce((count, conns) => count + conns.length, 0);
    
    log(`Broadcasting notification to all users (${totalConnections} connections)`, 'websocket');
    
    // Iterate through all connections using forEach
    this.connections.forEach(userConnections => {
      userConnections.forEach(connection => {
        this.sendToSocket(connection.socket, data);
      });
    });
  }
  
  /**
   * Send a message to a specific WebSocket connection
   */
  private sendToSocket(socket: WebSocket, data: any): void {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(data));
    }
  }
  
  /**
   * Send an error message to a socket
   */
  private sendError(socket: WebSocket, message: string): void {
    this.sendToSocket(socket, {
      type: 'error',
      message
    });
  }
  
  /**
   * Generate a unique connection ID
   */
  private generateConnectionId(): string {
    return Math.random().toString(36).substring(2, 15);
  }
  
  /**
   * Get device tokens for a specific user (for mobile push notifications)
   */
  getDeviceTokens(userId: number): string[] {
    const userConnections = this.connections.get(userId);
    if (!userConnections) return [];
    
    return userConnections
      .filter(conn => conn.deviceToken)
      .map(conn => conn.deviceToken as string);
  }
  
  /**
   * Get the total number of active connections
   */
  getConnectionsCount(): number {
    return this.connectionIds.size;
  }
  
  /**
   * Get the number of unique users connected
   */
  getUsersCount(): number {
    return this.connections.size;
  }
}

/**
 * Helper function to send a notification via WebSocket
 * @param userId The user ID to send the notification to
 * @param notification The notification object from the database
 */
export async function sendPushNotification(userId: number, notification: any): Promise<void> {
  if (!userId) return;

  try {
    // Send via WebSocket if the user is connected
    websocketManager.sendToUser(userId, {
      type: 'notification',
      notification
    });

    // In a real implementation, you would also send to external push notification services
    // like Firebase Cloud Messaging (FCM) or Apple Push Notification Service (APNS)
    // This would require storing device tokens in your database
    
    const deviceTokens = websocketManager.getDeviceTokens(userId);
    if (deviceTokens.length > 0) {
      console.log(`Would send push notification to ${deviceTokens.length} devices for user ${userId}`);
      // Here you would implement the call to FCM or APNS
    }
  } catch (error) {
    console.error(`Error sending push notification to user ${userId}:`, error);
  }
}

// Export a singleton instance
export const websocketManager = new WebSocketManager();