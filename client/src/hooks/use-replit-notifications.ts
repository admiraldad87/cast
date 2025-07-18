// iPhone/Replit-specific notification fallback system
import { useState, useEffect } from 'react';
import { useToast } from './use-toast';
import { apiRequest } from '@/lib/queryClient';

export function useReplitNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const { toast } = useToast();
  
  // Check if we're in Replit mobile environment
  const isReplitMobile = navigator.userAgent.includes('Replit') && 
    navigator.userAgent.includes('iPhone');
  
  // For iPhone in Replit, use in-app toast notifications as fallback
  const showNotification = async (title: string, body: string, options?: { 
    icon?: string; 
    badge?: string;
    tag?: string; 
  }) => {
    if (isReplitMobile) {
      // Use toast notifications for iPhone/Replit
      toast({
        title: title,
        description: body,
        duration: 5000,
      });
      
      // Also save to server for persistence
      try {
        await apiRequest.post('/api/notifications', {
          type: 'push_fallback',
          message: `${title}: ${body}`,
        });
      } catch (error) {
        console.error('Failed to save notification:', error);
      }
    } else if ('Notification' in window && Notification.permission === 'granted') {
      // Use real notifications on supported browsers
      new Notification(title, { body, ...options });
    }
  };
  
  const requestPermission = async () => {
    if (isReplitMobile) {
      // For iPhone/Replit, just enable our fallback system
      setPermission('granted');
      toast({
        title: "Notifications Enabled!",
        description: "You'll receive in-app alerts for important updates.",
        duration: 4000,
      });
      
      // Save preference to server
      try {
        await apiRequest.post('/api/user/preferences', {
          replitNotificationsEnabled: true
        });
      } catch (error) {
        console.error('Failed to save preference:', error);
      }
      
      return 'granted';
    } else if ('Notification' in window) {
      // Standard notification request for other browsers
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    }
    
    return 'denied';
  };
  
  useEffect(() => {
    // Check current permission state
    if (isReplitMobile) {
      // Check if user has already enabled Replit notifications
      const checkPreference = async () => {
        try {
          const response = await fetch('/api/user/preferences');
          if (response.ok) {
            const data = await response.json();
            if (data.replitNotificationsEnabled) {
              setPermission('granted');
            }
          }
        } catch (error) {
          console.error('Failed to check preference:', error);
        }
      };
      checkPreference();
    } else if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);
  
  return {
    permission,
    requestPermission,
    showNotification,
    isSupported: isReplitMobile || 'Notification' in window,
    isReplitMobile
  };
}