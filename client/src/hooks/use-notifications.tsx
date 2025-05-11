import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { useWebSocket } from './use-websocket';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from './use-toast';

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
  title?: string;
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
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Get notifications from API
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['/api/notifications'],
    queryFn: async () => {
      const res = await fetch('/api/notifications');
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json();
    },
  });
  
  // WebSocket for real-time notifications
  const { isConnected, markNotificationRead, markAllNotificationsRead } = useWebSocket({
    onMessage: (data) => {
      if (data.type === 'notification') {
        // Add new notification to cache
        queryClient.setQueryData(['/api/notifications'], (old: Notification[] = []) => {
          // Check if notification already exists
          if (old.some(n => n.id === data.notification.id)) return old;
          
          // Add to beginning of array
          return [data.notification, ...old];
        });
        
        // Show toast notification
        toast({
          title: data.notification.title || data.notification.type.replace(/_/g, ' '),
          description: data.notification.message,
          variant: 'default',
        });
      }
    }
  });
  
  // Calculate unread count
  const unreadCount = notifications.filter(n => !n.read).length;
  
  // Mark notification as read
  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to mark notification as read');
      return res.json();
    },
    onMutate: (id) => {
      // Optimistically update the UI
      queryClient.setQueryData(['/api/notifications'], (old: Notification[] = []) => {
        return old.map(n => n.id === id ? { ...n, read: true } : n);
      });
      
      // Also send via WebSocket if connected
      if (isConnected) {
        markNotificationRead(id);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    }
  });
  
  // Mark all notifications as read
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications/read-all', {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to mark all notifications as read');
      return res.json();
    },
    onMutate: () => {
      // Optimistically update the UI
      queryClient.setQueryData(['/api/notifications'], (old: Notification[] = []) => {
        return old.map(n => ({ ...n, read: true }));
      });
      
      // Also send via WebSocket if connected
      if (isConnected) {
        markAllNotificationsRead();
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    }
  });
  
  // Delete notification
  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/notifications/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete notification');
      return res.json();
    },
    onMutate: (id) => {
      // Optimistically update the UI
      queryClient.setQueryData(['/api/notifications'], (old: Notification[] = []) => {
        return old.filter(n => n.id !== id);
      });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    }
  });
  
  return (
    <NotificationContext.Provider
      value={{
        notifications,
        isLoading,
        unreadCount,
        markAsRead: markAsReadMutation.mutateAsync,
        markAllAsRead: markAllAsReadMutation.mutateAsync,
        deleteNotification: deleteNotificationMutation.mutateAsync,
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