import { useEffect, useRef, useState, useCallback } from 'react';
import { useAuth } from './use-auth';

interface WebSocketOptions {
  onOpen?: () => void;
  onClose?: () => void;
  onError?: (error: Event) => void;
  onMessage?: (data: any) => void;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
}

export function useWebSocket(options: WebSocketOptions = {}) {
  const { 
    onOpen, 
    onClose, 
    onError, 
    onMessage,
    reconnectInterval = 1000,
    maxReconnectAttempts = 5
  } = options;
  
  const { user } = useAuth();
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  // Get JWT token from localStorage
  const getAuthToken = useCallback(() => {
    // Try to get the token from local storage
    return localStorage.getItem('authToken');
  }, []);

  // Create a WebSocket connection
  const connect = useCallback(async () => {
    if (!user?.id || socketRef.current?.readyState === WebSocket.OPEN) return;
    
    try {
      setIsConnecting(true);
      
      // Close existing connection if there is one
      if (socketRef.current) {
        socketRef.current.close();
      }
      
      // Determine the WebSocket URL
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      
      console.log(`Connecting to WebSocket at ${wsUrl}`);
      
      // Create new WebSocket connection
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;
      
      socket.onopen = () => {
        console.log('WebSocket connection established');
        setIsConnected(true);
        setIsConnecting(false);
        reconnectAttemptsRef.current = 0;
        
        // Authenticate the connection
        if (user?.id) {
          const token = getAuthToken();
          if (token) {
            socket.send(JSON.stringify({
              type: 'auth',
              token
            }));
          }
        }
        
        if (onOpen) onOpen();
      };
      
      socket.onclose = () => {
        console.log('WebSocket connection closed');
        setIsConnected(false);
        setIsConnecting(false);
        
        if (onClose) onClose();
        
        // Attempt to reconnect
        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current++;
          console.log(`Attempting to reconnect in ${reconnectInterval / 1000} seconds...`);
          setTimeout(connect, reconnectInterval);
        } else {
          console.log('Maximum reconnection attempts reached');
        }
      };
      
      socket.onerror = (error) => {
        console.error('WebSocket error:', error);
        if (onError) onError(error);
      };
      
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('WebSocket message received:', data);
          
          if (data.type === 'auth_success') {
            console.log('WebSocket authentication successful');
          } 
          
          if (onMessage) onMessage(data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };
    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
      setIsConnecting(false);
    }
  }, [user?.id, getAuthToken, onOpen, onClose, onError, onMessage, reconnectInterval, maxReconnectAttempts]);
  
  // Disconnect the WebSocket
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
      setIsConnected(false);
    }
  }, []);
  
  // Send a message through the WebSocket
  const sendMessage = useCallback((message: any) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(typeof message === 'string' ? message : JSON.stringify(message));
      return true;
    }
    return false;
  }, []);
  
  // Mark a notification as read
  const markNotificationRead = useCallback((notificationId: string) => {
    return sendMessage({
      type: 'mark_read',
      id: notificationId
    });
  }, [sendMessage]);
  
  // Mark all notifications as read
  const markAllNotificationsRead = useCallback(() => {
    return sendMessage({
      type: 'mark_all_read'
    });
  }, [sendMessage]);
  
  // Connect when the component mounts and the user is logged in
  useEffect(() => {
    if (user?.id) {
      connect();
    }
    
    return () => {
      disconnect();
    };
  }, [user?.id, connect, disconnect]);
  
  return {
    isConnected,
    isConnecting,
    connect,
    disconnect,
    sendMessage,
    markNotificationRead,
    markAllNotificationsRead
  };
}