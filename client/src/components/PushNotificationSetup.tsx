import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { pushNotificationService } from '@/utils/pushNotifications';
import { Bell, BellOff, AlertTriangle, Cloud } from 'lucide-react';

interface NotificationPreferences {
  generalNotifications: boolean;
  weatherAlerts: boolean;
  creekReports: boolean;
  socialUpdates: boolean;
}

export default function PushNotificationSetup() {
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    generalNotifications: true,
    weatherAlerts: true,
    creekReports: false,
    socialUpdates: false
  });
  const { toast } = useToast();

  useEffect(() => {
    initializeNotifications();
  }, []);

  const initializeNotifications = async () => {
    console.log('🚀 Initializing push notifications component...');
    const supported = await pushNotificationService.initialize();
    console.log('📋 Push notifications supported:', supported);
    setIsSupported(supported);
    
    if (supported) {
      const currentPermission = Notification.permission;
      console.log('🔐 Current notification permission:', currentPermission);
      setPermission(currentPermission);
      
      const subscribed = await pushNotificationService.isSubscribed();
      console.log('📱 Already subscribed:', subscribed);
      setIsSubscribed(subscribed);
      
      // Load user preferences
      if (subscribed) {
        loadNotificationPreferences();
      }
    }
  };

  const loadNotificationPreferences = async () => {
    try {
      const response = await fetch('/api/push-notifications/preferences');
      if (response.ok) {
        const prefs = await response.json();
        setPreferences(prefs);
      }
    } catch (error) {
      console.error('Failed to load preferences:', error);
    }
  };

  const handleSubscribe = async () => {
    console.log('🔔 User clicked subscribe button');
    setIsLoading(true);
    try {
      console.log('📞 Calling pushNotificationService.subscribe()...');
      const subscription = await pushNotificationService.subscribe();
      console.log('📱 Subscription result:', subscription);
      
      if (subscription) {
        setIsSubscribed(true);
        setPermission('granted');
        toast({
          title: 'Notifications Enabled',
          description: 'You will now receive push notifications from OurCasts.',
        });
        
        // Save initial preferences
        await saveNotificationPreferences();
        console.log('✅ Push notifications successfully enabled');
      } else {
        console.log('❌ Subscription failed - no subscription returned');
      }
    } catch (error) {
      console.error('❌ Subscription failed:', error);
      toast({
        title: 'Subscription Failed',
        description: error instanceof Error ? error.message : 'Failed to enable notifications.',
        variant: 'destructive',
      });
    }
    setIsLoading(false);
  };

  const handleUnsubscribe = async () => {
    setIsLoading(true);
    try {
      const success = await pushNotificationService.unsubscribe();
      if (success) {
        setIsSubscribed(false);
        toast({
          title: 'Notifications Disabled',
          description: 'You will no longer receive push notifications.',
        });
      }
    } catch (error) {
      console.error('Unsubscribe failed:', error);
      toast({
        title: 'Unsubscribe Failed',
        description: 'Failed to disable notifications.',
        variant: 'destructive',
      });
    }
    setIsLoading(false);
  };

  const saveNotificationPreferences = async () => {
    try {
      const types = Object.entries(preferences)
        .filter(([_, enabled]) => enabled)
        .map(([type, _]) => type);
      
      await pushNotificationService.subscribeToNotifications(types);
      
      toast({
        title: 'Preferences Saved',
        description: 'Your notification preferences have been updated.',
      });
    } catch (error) {
      console.error('Failed to save preferences:', error);
      toast({
        title: 'Save Failed',
        description: 'Failed to save notification preferences.',
        variant: 'destructive',
      });
    }
  };

  const handlePreferenceChange = (key: keyof NotificationPreferences, value: boolean) => {
    setPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleTestNotification = async () => {
    try {
      await pushNotificationService.sendTestNotification();
      toast({
        title: 'Test Sent',
        description: 'Check if you received the test notification.',
      });
    } catch (error) {
      toast({
        title: 'Test Failed',
        description: 'Failed to send test notification.',
        variant: 'destructive',
      });
    }
  };

  if (!isSupported) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellOff className="h-5 w-5" />
            Push Notifications Unavailable
          </CardTitle>
          <CardDescription>
            Your browser doesn't support push notifications or you're browsing in an unsupported mode.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Push Notifications
          </CardTitle>
          <CardDescription>
            Stay updated with real-time notifications for weather alerts, creek reports, and more.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {permission === 'denied' && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2 text-red-800">
                <AlertTriangle className="h-4 w-4" />
                <span className="font-medium">Notifications Blocked</span>
              </div>
              <p className="text-sm text-red-700 mt-1">
                Please enable notifications in your browser settings to receive updates.
              </p>
            </div>
          )}

          {!isSubscribed ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Enable push notifications to receive instant updates about weather alerts and creek conditions.
              </p>
              <Button 
                onClick={handleSubscribe} 
                disabled={isLoading || permission === 'denied'}
                className="w-full"
              >
                {isLoading ? 'Enabling...' : 'Enable Notifications'}
              </Button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-green-600">
                  <Bell className="h-4 w-4" />
                  <span className="font-medium">Notifications Enabled</span>
                </div>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleTestNotification}
                >
                  Test Notification
                </Button>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium">Notification Types</h4>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="weather-alerts" className="flex items-center gap-2">
                        <Cloud className="h-4 w-4" />
                        Weather Alerts
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Severe weather warnings for your favorite creeks
                      </p>
                    </div>
                    <Switch
                      id="weather-alerts"
                      checked={preferences.weatherAlerts}
                      onCheckedChange={(checked) => handlePreferenceChange('weatherAlerts', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="general-notifications">General Notifications</Label>
                      <p className="text-xs text-muted-foreground">
                        Site updates and important announcements
                      </p>
                    </div>
                    <Switch
                      id="general-notifications"
                      checked={preferences.generalNotifications}
                      onCheckedChange={(checked) => handlePreferenceChange('generalNotifications', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="creek-reports">Creek Reports</Label>
                      <p className="text-xs text-muted-foreground">
                        New fishing reports for your favorite creeks
                      </p>
                    </div>
                    <Switch
                      id="creek-reports"
                      checked={preferences.creekReports}
                      onCheckedChange={(checked) => handlePreferenceChange('creekReports', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="social-updates">Social Updates</Label>
                      <p className="text-xs text-muted-foreground">
                        Likes, comments, and follows
                      </p>
                    </div>
                    <Switch
                      id="social-updates"
                      checked={preferences.socialUpdates}
                      onCheckedChange={(checked) => handlePreferenceChange('socialUpdates', checked)}
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={saveNotificationPreferences} className="flex-1">
                    Save Preferences
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={handleUnsubscribe}
                    disabled={isLoading}
                  >
                    {isLoading ? 'Disabling...' : 'Disable'}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}