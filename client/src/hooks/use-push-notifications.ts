import { useState, useEffect } from 'react';
import { pushNotificationService } from '@/utils/pushNotifications';

export function usePushNotifications() {
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    initializePushNotifications();
  }, []);

  const initializePushNotifications = async () => {
    try {
      const supported = await pushNotificationService.initialize();
      setIsSupported(supported);
      
      if (supported) {
        setPermission(Notification.permission);
        const subscribed = await pushNotificationService.isSubscribed();
        setIsSubscribed(subscribed);
      }
    } catch (error) {
      console.error('Push notification initialization failed:', error);
    }
  };

  const subscribe = async () => {
    setIsLoading(true);
    try {
      const subscription = await pushNotificationService.subscribe();
      setIsSubscribed(!!subscription);
      setPermission('granted');
      return subscription;
    } catch (error) {
      console.error('Push subscription failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const unsubscribe = async () => {
    setIsLoading(true);
    try {
      const success = await pushNotificationService.unsubscribe();
      if (success) {
        setIsSubscribed(false);
      }
      return success;
    } catch (error) {
      console.error('Push unsubscribe failed:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const sendTestNotification = async () => {
    try {
      await pushNotificationService.sendTestNotification();
    } catch (error) {
      console.error('Test notification failed:', error);
      throw error;
    }
  };

  return {
    isSupported,
    isSubscribed,
    permission,
    isLoading,
    subscribe,
    unsubscribe,
    sendTestNotification,
    refresh: initializePushNotifications
  };
}