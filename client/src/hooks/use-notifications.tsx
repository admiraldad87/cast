import { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import { useWebSocket } from './use-websocket';
import { useAuth } from './use-auth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export type NotificationType = 
  | 'creek_update' 
  | 'creek_favorite' 
  | 'creek_favorite_added'
  | 'creek_updated'
  | 'lure_price_alert'
  | 'cast_liked'
  | 'cast_commented'
  | 'system'
  | 'test';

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

interface NotificationContextType {
  notifications: Notification[];
  isLoading: boolean;
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  // Sound effect for new notifications
  const notificationSound = new Audio('/notification-sound.mp3');

  // Set up WebSocket connection with callbacks
  const { isConnected, markNotificationRead, markAllNotificationsRead } = useWebSocket({
    onMessage: (data) => {
      if (data.type === 'notification') {
        // Play notification sound if enabled in user preferences
        // In this implementation, we'll always play the sound
        notificationSound.play().catch(err => console.error('Error playing notification sound:', err));
        
        // Add new notification to state
        setNotifications(prev => [data.notification, ...prev]);
        
        // Update unread count
        setUnreadCount(prev => prev + 1);
        
        // Show toast notification
        toast({
          title: data.notification.title || 'New Notification',
          description: data.notification.message,
          variant: 'default',
          duration: 5000,
        });
        
        // Invalidate notifications query to refresh data
        queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      }
    }
  });

  // Fetch notifications from the API
  const { data, isLoading } = useQuery({
    queryKey: ['/api/notifications'],
    queryFn: async () => {
      if (!user?.id) return { notifications: [], unreadCount: 0 };
      
      const response = await fetch('/api/notifications');
      if (!response.ok) {
        throw new Error('Failed to fetch notifications');
      }
      
      return response.json();
    },
    enabled: !!user?.id,
  });

  // Update local state when notifications data changes
  useEffect(() => {
    if (data) {
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    }
  }, [data]);

  // Mark a notification as read
  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      // Update via API
      const response = await fetch(`/api/notifications/${id}/read`, {
        method: 'PUT',
      });
      
      if (!response.ok) {
        throw new Error('Failed to mark notification as read');
      }
      
      // Also update via WebSocket for real-time updates
      markNotificationRead(id);
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    },
    onError: (error) => {
      console.error('Error marking notification as read:', error);
      toast({
        title: 'Error',
        description: 'Failed to mark notification as read',
        variant: 'destructive',
      });
    },
  });

  // Mark all notifications as read
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      // Update via API
      const response = await fetch('/api/notifications/read-all', {
        method: 'PUT',
      });
      
      if (!response.ok) {
        throw new Error('Failed to mark all notifications as read');
      }
      
      // Also update via WebSocket for real-time updates
      markAllNotificationsRead();
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    },
    onError: (error) => {
      console.error('Error marking all notifications as read:', error);
      toast({
        title: 'Error',
        description: 'Failed to mark all notifications as read',
        variant: 'destructive',
      });
    },
  });

  // Delete a notification
  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/notifications/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete notification');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    },
    onError: (error) => {
      console.error('Error deleting notification:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete notification',
        variant: 'destructive',
      });
    },
  });

  // Mark a notification as read
  const markAsRead = async (id: string) => {
    await markAsReadMutation.mutateAsync(id);
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    await markAllAsReadMutation.mutateAsync();
  };

  // Delete a notification
  const deleteNotification = async (id: string) => {
    await deleteNotificationMutation.mutateAsync(id);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        isLoading,
        unreadCount,
        markAsRead,
        markAllAsRead,
        deleteNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}