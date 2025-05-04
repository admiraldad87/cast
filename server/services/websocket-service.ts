import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import jwt from 'jsonwebtoken';

export class WebSocketService {
  private wss: WebSocketServer | null = null;
  private activeConnections: Map<number, Set<WebSocket>> = new Map();
  
  /**
   * Initialize WebSocket server
   */
  initialize(httpServer: Server): void {
    if (this.wss) {
      return; // Already initialized
    }
    
    // Create WebSocket server on a specific path to avoid conflicts with Vite's HMR
    this.wss = new WebSocketServer({ 
      server: httpServer,
      path: '/ws',
    });
    
    this.setupEventHandlers();
    
    console.log('WebSocket server initialized');
  }
  
  /**
   * Setup WebSocket server event handlers
   */
  private setupEventHandlers(): void {
    if (!this.wss) {
      return;
    }
    
    this.wss.on('connection', (ws: WebSocket, req) => {
      let userId: number | null = null;
      
      // Extract token from query parameter or cookies
      const token = this.extractTokenFromRequest(req);
      
      if (token) {
        try {
          // Verify token and extract user ID
          const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
          userId = decoded.userId;
          
          // Add connection to active connections map
          this.addConnection(userId, ws);
          
          // Send authentication success message
          ws.send(JSON.stringify({
            type: 'auth_success',
            message: 'Authentication successful',
            userId: userId,
          }));
          
          console.log(`WebSocket connection authenticated for user ${userId}`);
        } catch (error) {
          console.error('WebSocket authentication error:', error);
          
          // Send authentication failure message
          ws.send(JSON.stringify({
            type: 'auth_failure',
            message: 'Authentication failed',
          }));
        }
      }
      
      // Handle incoming messages
      ws.on('message', (message: Buffer) => {
        try {
          const messageData = JSON.parse(message.toString());
          console.log('Received message:', messageData);
          
          // Handle different message types
          switch (messageData.type) {
            case 'ping':
              ws.send(JSON.stringify({
                type: 'pong',
                timestamp: new Date().toISOString(),
              }));
              break;
              
            default:
              console.log('Unhandled message type:', messageData.type);
              break;
          }
        } catch (error) {
          console.error('Error handling WebSocket message:', error);
        }
      });
      
      // Handle connection close
      ws.on('close', () => {
        console.log('WebSocket connection closed');
        
        // Remove connection from active connections map
        if (userId !== null) {
          this.removeConnection(userId, ws);
        }
      });
    });
  }
  
  /**
   * Extract token from request (query parameter or cookies)
   */
  private extractTokenFromRequest(req: any): string | null {
    // Try to get token from query parameter
    const url = new URL(req.url, `http://${req.headers.host}`);
    const tokenParam = url.searchParams.get('token');
    
    if (tokenParam) {
      return tokenParam;
    }
    
    // Try to get token from authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    
    // Try to get token from cookies
    const cookies = req.headers.cookie;
    if (cookies) {
      const tokenCookie = cookies.split(';')
        .map(cookie => cookie.trim())
        .find(cookie => cookie.startsWith('token='));
      
      if (tokenCookie) {
        return tokenCookie.substring(6);
      }
    }
    
    return null;
  }
  
  /**
   * Add connection to active connections map
   */
  private addConnection(userId: number, ws: WebSocket): void {
    if (!this.activeConnections.has(userId)) {
      this.activeConnections.set(userId, new Set());
    }
    
    this.activeConnections.get(userId)!.add(ws);
  }
  
  /**
   * Remove connection from active connections map
   */
  private removeConnection(userId: number, ws: WebSocket): void {
    const connections = this.activeConnections.get(userId);
    
    if (connections) {
      connections.delete(ws);
      
      if (connections.size === 0) {
        this.activeConnections.delete(userId);
      }
    }
  }
  
  /**
   * Send message to specific user
   */
  sendToUser(userId: number, data: any): void {
    const connections = this.activeConnections.get(userId);
    
    if (!connections || connections.size === 0) {
      return; // No active connections for this user
    }
    
    const message = JSON.stringify(data);
    
    connections.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }
  
  /**
   * Send message to all connected users
   */
  broadcast(data: any): void {
    if (!this.wss) {
      return;
    }
    
    const message = JSON.stringify(data);
    
    this.wss.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }
  
  /**
   * Get number of active connections
   */
  getConnectionCount(): number {
    let count = 0;
    
    this.activeConnections.forEach(connections => {
      count += connections.size;
    });
    
    return count;
  }
}

// Singleton instance
export const webSocketService = new WebSocketService();