import { useState, useEffect } from 'react';
import { useUser } from '@/hooks/use-user';
import { pushNotificationService } from '@/utils/pushNotifications';

export function useNotificationPrompt() {
  const [showPrompt, setShowPrompt] = useState(false);
  const { user, isLoading: userLoading } = useUser();

  useEffect(() => {
    // Add delay to ensure user state is fully loaded
    const timer = setTimeout(() => {
      checkShouldShowPrompt();
    }, 1000);
    
    return () => clearTimeout(timer);
  }, [user, userLoading]);

  const checkShouldShowPrompt = async () => {
    // Don't show for guests or while user is loading
    if (userLoading || !user || user.id <= 0) {
      return;
    }

    try {
      // Check if user has already been prompted (reset for testing)
      const hasBeenPrompted = localStorage.getItem('notification-prompt-shown') === 'true';
      if (hasBeenPrompted) {
        console.log('📋 User has already been prompted for notifications');
        // For testing: reset the flag to show prompt again
        console.log('🔄 Resetting notification prompt for testing...');
        localStorage.removeItem('notification-prompt-shown');
        localStorage.removeItem('notifications-enabled');
      }

      // Check if browser supports notifications
      const isSupported = await pushNotificationService.initialize();
      if (!isSupported) {
        console.log('📱 Push notifications not supported, skipping prompt');
        // Mark as shown so we don't keep checking
        localStorage.setItem('notification-prompt-shown', 'true');
        return;
      }
      
      // For testing: force show prompt even if APIs seem unsupported
      const forceShow = new URLSearchParams(window.location.search).get('force-notifications') === 'true';
      if (forceShow) {
        console.log('🔧 Force showing notification prompt via URL parameter');
        setShowPrompt(true);
        return;
      }
      
      // For Replit mobile environment: show prompt if user wants to test
      const userAgent = navigator.userAgent;
      const isReplit = userAgent.includes('Replit');
      if (isReplit && window.confirm('Your browser may have limited notification support. Would you like to try enabling notifications anyway?')) {
        console.log('🔧 User confirmed to test notifications in Replit environment');
        setShowPrompt(true);
        return;
      }

      // Check if already subscribed
      const isSubscribed = await pushNotificationService.isSubscribed();
      if (isSubscribed) {
        console.log('✅ User already subscribed to notifications');
        localStorage.setItem('notification-prompt-shown', 'true');
        localStorage.setItem('notifications-enabled', 'true');
        return;
      }

      // Check current permission status
      const permission = Notification.permission;
      if (permission === 'denied') {
        console.log('🚫 Notifications denied by user previously');
        localStorage.setItem('notification-prompt-shown', 'true');
        localStorage.setItem('notifications-enabled', 'false');
        return;
      }

      // Show prompt for new authenticated users
      console.log('🔔 Showing notification prompt for new user');
      setShowPrompt(true);
      
    } catch (error) {
      console.error('❌ Error checking notification prompt status:', error);
    }
  };

  const closePrompt = () => {
    setShowPrompt(false);
  };

  // Reset prompt checking when user changes (login/logout)
  const resetPromptCheck = () => {
    // Clear previous user's preferences
    localStorage.removeItem('notification-prompt-shown');
    localStorage.removeItem('notifications-enabled');
    
    if (user && user.id > 0) {
      checkShouldShowPrompt();
    }
  };

  return {
    showPrompt,
    closePrompt,
    resetPromptCheck,
    userId: user?.id || -1
  };
}