import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';

// Define context shape
interface WebSocketContextType {
  connected: boolean;
  sendMessage: (message: any) => void;
  lastMessage: any | null;
}

// Create context with default values
const WebSocketContext = createContext<WebSocketContextType>({
  connected: false,
  sendMessage: () => {},
  lastMessage: null,
});

// Custom hook to use the WebSocket context
export const useWebSocket = () => useContext(WebSocketContext);

// Provider component
export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Temporarily disable WebSocket completely to stop connection loops
  return (
    <WebSocketContext.Provider value={{
      connected: false,
      sendMessage: () => {}, // No-op function
      lastMessage: null,
    }}>
      {children}
    </WebSocketContext.Provider>
  );
  
  // Function to establish WebSocket connection
  const connectWebSocket = useCallback(() => {
    // Prevent connection if authentication has failed or user is not authenticated
    if (authenticationFailed || !user?.id || reconnectAttempts >= 3) {
      console.log('WebSocket connection blocked: auth failed, no user, or max attempts reached');
      return;
    }
    
    if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
      console.log('WebSocket already connected or connecting, skipping connection');
      return;
    }
    
    // Construct the WebSocket URL based on the current protocol and host
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    console.log(`Connecting to WebSocket at ${wsUrl}`);
    
    try {
      const newSocket = new WebSocket(wsUrl);
      
      // Connection opened
      newSocket.addEventListener('open', () => {
        console.log('WebSocket connection established');
        setConnected(true);
        setReconnectAttempts(0);
        
        // If user is logged in, authenticate the WebSocket connection
        if (user?.id) {
          newSocket.send(JSON.stringify({
            type: 'auth',
            userId: user.id
          }));
        }
      });
      
      // Listen for messages
      newSocket.addEventListener('message', (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('WebSocket message received:', data);
          
          // Handle authentication errors to prevent login loops
          if (data.type === 'error' && data.message === 'Authentication required') {
            console.log('WebSocket authentication failed, stopping all connection attempts');
            setAuthenticationFailed(true);
            setReconnectAttempts(5); // Prevent further reconnection attempts
            newSocket.close();
            return;
          }
          
          // Handle different message types
          if (data.type === 'notification') {
            // Show toast notification if this is a new notification
            toast({
              title: data.notification.type || 'Notification',
              description: data.notification.message || 'You have a new notification',
              variant: 'default',
            });
          }
          
          // Update last message received
          setLastMessage(data);
        } catch (error) {
          console.error('Error processing WebSocket message:', error);
        }
      });
      
      // Listen for connection close
      newSocket.addEventListener('close', () => {
        console.log('WebSocket connection closed');
        setConnected(false);
        
        // Implement reconnection logic with stricter limits
        if (reconnectAttempts < 3 && user?.id) {
          const timeout = Math.min(1000 * Math.pow(2, reconnectAttempts), 10000);
          console.log(`Attempting to reconnect in ${timeout / 1000} seconds... (attempt ${reconnectAttempts + 1}/3)`);
          
          setTimeout(() => {
            setReconnectAttempts(prev => prev + 1);
            connectWebSocket();
          }, timeout);
        } else {
          console.log('Maximum reconnection attempts reached or user not authenticated');
          setReconnectAttempts(0); // Reset for future connections
        }
      });
      
      // Listen for errors
      newSocket.addEventListener('error', (error) => {
        console.error('WebSocket error:', error);
      });
      
      // Save the socket instance
      setSocket(newSocket);
    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
    }
  }, [user, toast, reconnectAttempts, socket]);
  
  // Connect WebSocket when component mounts or user changes
  useEffect(() => {
    if (user?.id) {
      connectWebSocket();
    } else {
      // Close existing connection if user is not authenticated
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close();
        setSocket(null);
        setConnected(false);
        setReconnectAttempts(0);
      }
    }
    
    // Clean up function
    return () => {
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    };
  }, [user?.id]);
  
  // Start a ping interval to keep the connection alive
  useEffect(() => {
    if (!socket || !connected) return;
    
    const pingInterval = setInterval(() => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({
          type: 'ping',
          timestamp: new Date().toISOString()
        }));
      }
    }, 30000); // Send ping every 30 seconds
    
    return () => clearInterval(pingInterval);
  }, [socket, connected]);
  
  // Function to send messages through the WebSocket
  const sendMessage = useCallback((message: any) => {
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(typeof message === 'string' ? message : JSON.stringify(message));
      return true;
    } else {
      console.warn('WebSocket is not connected, cannot send message');
      
      // Try to reconnect if not connected
      if (!connected) {
        connectWebSocket();
      }
      
      return false;
    }
  }, [socket, connected, connectWebSocket]);
  
  // Context value
  const contextValue: WebSocketContextType = {
    connected,
    sendMessage,
    lastMessage,
  };
  
  return (
    <WebSocketContext.Provider value={contextValue}>
      {children}
    </WebSocketContext.Provider>
  );
};