import React, { createContext, useContext, useEffect, useState } from 'react';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';

type WebSocketContextType = {
  connected: boolean;
  lastMessage: any | null;
  sendMessage: (message: any) => void;
};

const WebSocketContext = createContext<WebSocketContextType>({
  connected: false,
  lastMessage: null,
  sendMessage: () => {},
});

export const useWebSocket = () => useContext(WebSocketContext);

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<any | null>(null);
  const { user, isLoggedIn } = useUser();
  const { toast } = useToast();

  useEffect(() => {
    // Only establish WebSocket connection if user is logged in
    if (!isLoggedIn || !user?.id) {
      return;
    }

    // Create WebSocket connection
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    console.log('Establishing WebSocket connection to:', wsUrl);
    const ws = new WebSocket(wsUrl);

    // Connection opened
    ws.addEventListener('open', () => {
      console.log('WebSocket connection established');
      setConnected(true);
      
      // Authenticate the connection with the user ID
      ws.send(JSON.stringify({
        type: 'auth',
        userId: user.id,
        deviceToken: localStorage.getItem('deviceToken') || undefined
      }));
    });

    // Listen for messages
    ws.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message received:', data);
        
        // Handle different message types
        if (data.type === 'notification') {
          // Handle new notification
          handleNewNotification(data.notification);
        } else if (data.type === 'auth_success') {
          console.log('WebSocket authentication successful');
        } else if (data.type === 'error') {
          console.error('WebSocket error:', data.message);
        }
        
        // Update the last message received
        setLastMessage(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    // Handle errors
    ws.addEventListener('error', (error) => {
      console.error('WebSocket error:', error);
      setConnected(false);
    });

    // Handle connection close
    ws.addEventListener('close', () => {
      console.log('WebSocket connection closed');
      setConnected(false);
    });

    // Set the socket state
    setSocket(ws);

    // Cleanup on unmount
    return () => {
      console.log('Closing WebSocket connection');
      ws.close();
    };
  }, [user?.id, isLoggedIn]);
  
  // Function to handle a new notification received via WebSocket
  const handleNewNotification = (notification: any) => {
    // Show a toast notification
    toast({
      title: 'New Notification',
      description: notification.message,
      variant: 'default',
      duration: 5000,
    });
    
    // You could also:
    // 1. Update a notifications count badge
    // 2. Play a sound
    // 3. Trigger a browser notification if permission is granted
    // 4. Update the notifications list in state
  };

  // Function to send a message via WebSocket
  const sendMessage = (message: any) => {
    if (socket && connected) {
      socket.send(JSON.stringify(message));
    } else {
      console.warn('Cannot send message: WebSocket not connected');
    }
  };

  return (
    <WebSocketContext.Provider value={{ connected, lastMessage, sendMessage }}>
      {children}
    </WebSocketContext.Provider>
  );
};