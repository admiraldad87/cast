import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Bell, BellOff, X } from 'lucide-react';
import { pushNotificationService } from '@/utils/pushNotifications';
import { useToast } from '@/hooks/use-toast';

interface PushNotificationPromptProps {
  isOpen: boolean;
  onClose: () => void;
  userId: number;
}

export default function PushNotificationPrompt({ isOpen, onClose, userId }: PushNotificationPromptProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleEnableNotifications = async () => {
    setIsLoading(true);
    try {
      console.log('🔔 User chose to enable notifications');
      
      // Check current permission status first
      if ('Notification' in window) {
        const currentPermission = Notification.permission;
        console.log('📋 Current notification permission:', currentPermission);
        
        if (currentPermission === 'denied') {
          // Permission was previously denied, inform user they need to reset in browser
          localStorage.setItem('notification-prompt-shown', 'true');
          localStorage.setItem('notifications-enabled', 'false');
          
          toast({
            title: 'Notifications Blocked',
            description: 'Please reset notification permissions in your browser settings and refresh the page.',
            variant: 'destructive',
          });
          onClose();
          setIsLoading(false);
          return;
        }
      }
      
      const subscription = await pushNotificationService.subscribe();
      
      if (subscription) {
        // Mark user preference as set
        localStorage.setItem('notification-prompt-shown', 'true');
        localStorage.setItem('notifications-enabled', 'true');
        
        toast({
          title: 'Notifications Enabled',
          description: 'You will now receive weather alerts and creek updates!',
        });
        
        console.log('✅ Notifications enabled successfully');
        onClose();
      } else {
        throw new Error('Failed to create subscription');
      }
    } catch (error) {
      console.error('❌ Failed to enable notifications:', error);
      
      // Still mark as shown to avoid repeated prompts
      localStorage.setItem('notification-prompt-shown', 'true');
      localStorage.setItem('notifications-enabled', 'false');
      
      // Provide more specific error messages
      let errorMessage = 'You can enable notifications later in settings.';
      if (error.message.includes('denied')) {
        errorMessage = 'Please allow notifications in your browser and try again.';
      } else if (error.message.includes('not supported')) {
        errorMessage = 'Your browser does not support push notifications.';
      }
      
      toast({
        title: 'Could Not Enable Notifications',
        description: errorMessage,
        variant: 'destructive',
      });
      onClose();
    }
    setIsLoading(false);
  };

  const handleDeclineNotifications = () => {
    console.log('🔕 User declined notifications');
    
    // Mark user preference as set
    localStorage.setItem('notification-prompt-shown', 'true');
    localStorage.setItem('notifications-enabled', 'false');
    
    toast({
      title: 'Notifications Disabled',
      description: 'You can enable them anytime in notification settings.',
    });
    
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Bell className="h-6 w-6 text-primary" />
            Stay Updated with Push Notifications
          </DialogTitle>
          <DialogDescription className="text-left space-y-3">
            <p>Get instant alerts for:</p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-blue-500 rounded-full"></span>
                <span>Severe weather warnings for your favorite creeks</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-green-500 rounded-full"></span>
                <span>New fishing reports in your area</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 bg-orange-500 rounded-full"></span>
                <span>Important site updates and features</span>
              </li>
            </ul>
            <p className="text-xs text-muted-foreground mt-3">
              You can change these preferences anytime in your notification settings.
            </p>
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex flex-col gap-3 mt-4">
          <Button 
            onClick={handleEnableNotifications} 
            disabled={isLoading}
            className="w-full"
          >
            <Bell className="h-4 w-4 mr-2" />
            {isLoading ? 'Enabling...' : 'Enable Notifications'}
          </Button>
          
          <Button 
            variant="outline" 
            onClick={handleDeclineNotifications}
            disabled={isLoading}
            className="w-full"
          >
            <BellOff className="h-4 w-4 mr-2" />
            Maybe Later
          </Button>
          
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleDeclineNotifications}
            disabled={isLoading}
            className="text-xs text-muted-foreground"
          >
            <X className="h-3 w-3 mr-1" />
            Don't ask again
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}