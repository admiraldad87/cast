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

// Provider component - simplified to not block app loading
export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [connected, setConnected] = useState<boolean>(false);
  const [lastMessage, setLastMessage] = useState<any | null>(null);
  const { user } = useUser();
  const { toast } = useToast();
  
  // Function to send messages through the WebSocket (stub for now)
  const sendMessage = useCallback((message: any) => {
    console.log('WebSocket sendMessage called (stub):', message);
    return false;
  }, []);
  
  // Try to connect to WebSocket in the background without blocking the app
  useEffect(() => {
    let socket: WebSocket | null = null;
    let timeoutId: NodeJS.Timeout;
    
    const attemptConnection = () => {
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws`;
        
        socket = new WebSocket(wsUrl);
        
        socket.addEventListener('open', () => {
          console.log('WebSocket connected successfully');
          setConnected(true);
          
          // Send auth message
          socket?.send(JSON.stringify({
            type: 'auth',
            userId: user?.id || null,
            anonymous: !user?.id
          }));
        });
        
        socket.addEventListener('message', (event) => {
          try {
            const data = JSON.parse(event.data);
            setLastMessage(data);
            
            if (data.type === 'notification' && data.notification) {
              toast({
                title: data.notification.type || 'Notification',
                description: data.notification.message || 'You have a new notification',
                variant: 'default',
              });
            }
          } catch (error) {
            console.error('WebSocket message parsing error:', error);
          }
        });
        
        socket.addEventListener('close', () => {
          console.log('WebSocket disconnected');
          setConnected(false);
          
          // Retry connection after 5 seconds (non-blocking)
          timeoutId = setTimeout(attemptConnection, 5000);
        });
        
        socket.addEventListener('error', (error) => {
          console.log('WebSocket connection failed, app will continue without real-time features');
          setConnected(false);
        });
        
      } catch (error) {
        console.log('WebSocket initialization failed, app will continue without real-time features');
        setConnected(false);
      }
    };
    
    // Start connection attempt after a short delay to avoid blocking app initialization
    timeoutId = setTimeout(attemptConnection, 1000);
    
    return () => {
      clearTimeout(timeoutId);
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
    };
  }, [user?.id, toast]);
  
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