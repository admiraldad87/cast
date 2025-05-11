import { useEffect, useState, useCallback, useRef } from 'react';
import { useUser } from './use-user';
import { useToast } from './use-toast';
import { queryClient } from '@/lib/queryClient';

// Define notification types
export type NotificationType = 
  | 'creek_update' 
  | 'creek_favorite' 
  | 'creek_favorite_added'
  | 'creek_updated'
  | 'lure_price_alert'
  | 'cast_liked'
  | 'cast_commented'
  | 'system';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  data?: {
    [key: string]: any;
  }
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [connected, setConnected] = useState<boolean>(false);
  const { user, isLoggedIn } = useUser();
  const { toast } = useToast();
  const socketRef = useRef<WebSocket | null>(null);
  
  // Connect to WebSocket
  const connect = useCallback(() => {
    if (!isLoggedIn || !user) return;
    
    try {
      // Create WebSocket connection
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      
      socketRef.current = new WebSocket(wsUrl);
      
      // Connection opened
      socketRef.current.addEventListener('open', () => {
        console.log('WebSocket connection established');
        setConnected(true);
        
        // Send authentication message
        if (socketRef.current?.readyState === WebSocket.OPEN) {
          socketRef.current.send(JSON.stringify({
            type: 'auth',
            token: localStorage.getItem('token') // Use stored JWT
          }));
        }
      });
      
      // Listen for messages
      socketRef.current.addEventListener('message', (event) => {
        try {
          const data = JSON.parse(event.data);
          
          // Handle different message types
          if (data.type === 'notification') {
            const newNotification: Notification = data.notification;
            
            // Update notifications list
            setNotifications(prev => [newNotification, ...prev]);
            setUnreadCount(count => count + 1);
            
            // Show toast for real-time notification
            toast({
              title: newNotification.title,
              description: newNotification.message,
              duration: 5000,
            });
            
            // Invalidate related queries based on notification type
            if (newNotification.type === 'creek_update' || newNotification.type === 'creek_updated') {
              queryClient.invalidateQueries({ queryKey: ['/api/creeks'] });
              
              if (newNotification.data?.creekId) {
                queryClient.invalidateQueries({ 
                  queryKey: ['/api/creeks', newNotification.data.creekId] 
                });
              }
            } else if (newNotification.type === 'lure_price_alert') {
              queryClient.invalidateQueries({ queryKey: ['/api/lures'] });
              
              if (newNotification.data?.lureId) {
                queryClient.invalidateQueries({ 
                  queryKey: ['/api/lures', newNotification.data.lureId] 
                });
              }
            } else if (newNotification.type === 'cast_liked' || newNotification.type === 'cast_commented') {
              queryClient.invalidateQueries({ queryKey: ['/api/casts'] });
              
              if (newNotification.data?.castId) {
                queryClient.invalidateQueries({ 
                  queryKey: ['/api/casts', newNotification.data.castId] 
                });
              }
            }
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      });
      
      // Connection closed
      socketRef.current.addEventListener('close', () => {
        console.log('WebSocket connection closed');
        setConnected(false);
        
        // Attempt to reconnect after a delay
        setTimeout(() => {
          if (isLoggedIn && user) {
            connect();
          }
        }, 3000);
      });
      
      // Connection error
      socketRef.current.addEventListener('error', (error) => {
        console.error('WebSocket error:', error);
        setConnected(false);
      });
      
    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
      setConnected(false);
    }
    
    // Cleanup function
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [isLoggedIn, user, toast]);
  
  // Mark notification as read
  const markAsRead = useCallback((id: string) => {
    setNotifications(prev => 
      prev.map(notification => 
        notification.id === id 
          ? { ...notification, read: true } 
          : notification
      )
    );
    
    // Only decrement if there are unread notifications
    if (unreadCount > 0) {
      setUnreadCount(count => count - 1);
    }
    
    // Send read status to server
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'mark_read',
        id
      }));
    }
  }, [unreadCount]);
  
  // Mark all notifications as read
  const markAllAsRead = useCallback(() => {
    setNotifications(prev => 
      prev.map(notification => ({ ...notification, read: true }))
    );
    setUnreadCount(0);
    
    // Send read status to server
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: 'mark_all_read'
      }));
    }
  }, []);
  
  // Initial connection and reconnection on auth changes
  useEffect(() => {
    // Close any existing connection
    if (socketRef.current) {
      socketRef.current.close();
      socketRef.current = null;
    }
    
    // Only connect if logged in
    if (isLoggedIn && user) {
      connect();
    }
    
    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
        socketRef.current = null;
      }
    };
  }, [isLoggedIn, user, connect]);
  
  // Load initial notifications on login
  useEffect(() => {
    if (isLoggedIn && user) {
      // Use React Query to fetch initial notifications
      fetch('/api/notifications')
        .then(res => res.json())
        .then(data => {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        })
        .catch(err => {
          console.error('Error fetching notifications:', err);
        });
    }
  }, [isLoggedIn, user]);
  
  return {
    notifications,
    unreadCount,
    connected,
    markAsRead,
    markAllAsRead
  };
}