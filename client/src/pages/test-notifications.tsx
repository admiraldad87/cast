import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMenu } from '@/hooks/use-menu';
import { PushNotificationService } from '@/utils/pushNotifications';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

export default function TestNotifications() {
  const { data: menuItems, isLoading: menuLoading } = useMenu('main');
  const [testResults, setTestResults] = useState<any>({});
  const { toast } = useToast();
  const pushService = new PushNotificationService();

  const runTests = async () => {
    const results: any = {};
    
    // Test 1: Check notification API support
    results.notificationAPI = 'Notification' in window;
    results.serviceWorkerAPI = 'serviceWorker' in navigator;
    results.pushManagerAPI = 'PushManager' in window;
    
    // Test 2: Check current permission
    if ('Notification' in window) {
      results.currentPermission = Notification.permission;
    }
    
    // Test 3: Try to register service worker
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js');
        results.serviceWorkerRegistered = true;
        results.serviceWorkerScope = registration.scope;
      } catch (error) {
        results.serviceWorkerRegistered = false;
        results.serviceWorkerError = error.message;
      }
    }
    
    // Test 4: Check VAPID key endpoint
    try {
      const response = await fetch('/api/push-notifications/vapid-key');
      const data = await response.json();
      results.vapidKeyAvailable = !!data.publicKey;
    } catch (error) {
      results.vapidKeyAvailable = false;
    }
    
    setTestResults(results);
  };

  const requestPermission = async () => {
    try {
      const permission = await Notification.requestPermission();
      toast({
        title: "Permission Result",
        description: `Notification permission: ${permission}`,
      });
      runTests(); // Re-run tests after permission change
    } catch (error) {
      toast({
        title: "Permission Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const subscribeToNotifications = async () => {
    try {
      const isInitialized = await pushService.initialize();
      if (!isInitialized) {
        throw new Error('Failed to initialize push service');
      }
      
      const subscription = await pushService.subscribe();
      if (subscription) {
        toast({
          title: "Success!",
          description: "Successfully subscribed to push notifications",
        });
      }
    } catch (error) {
      toast({
        title: "Subscription Error", 
        description: error.message,
        variant: "destructive"
      });
    }
  };

  return (
    <div className="container mx-auto p-4 space-y-6">
      <h1 className="text-3xl font-bold">Notification & Menu Test Page</h1>
      
      {/* Menu Test */}
      <Card>
        <CardHeader>
          <CardTitle>Menu Items Test</CardTitle>
        </CardHeader>
        <CardContent>
          {menuLoading ? (
            <p>Loading menu...</p>
          ) : (
            <div className="space-y-2">
              <p className="font-semibold">Found {menuItems?.length || 0} menu items</p>
              <div className="grid grid-cols-2 gap-2">
                {menuItems?.slice(0, 6).map((item) => (
                  <div key={item.id} className="p-2 border rounded">
                    <p className="font-medium">{item.label}</p>
                    <Badge variant="outline" className="text-xs">
                      {item.permissionLevel}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Notification Tests */}
      <Card>
        <CardHeader>
          <CardTitle>Push Notification Tests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <Button onClick={runTests}>Run Tests</Button>
            <Button onClick={requestPermission} variant="secondary">
              Request Permission
            </Button>
            <Button onClick={subscribeToNotifications} variant="default">
              Subscribe to Notifications
            </Button>
          </div>
          
          {Object.keys(testResults).length > 0 && (
            <div className="space-y-2 mt-4">
              <h3 className="font-semibold">Test Results:</h3>
              {Object.entries(testResults).map(([key, value]) => (
                <div key={key} className="flex justify-between p-2 bg-gray-50 rounded">
                  <span className="font-medium">{key}:</span>
                  <span className={typeof value === 'boolean' ? (value ? 'text-green-600' : 'text-red-600') : ''}>
                    {String(value)}
                  </span>
                </div>
              ))}
            </div>
          )}
          
          <div className="mt-4 p-4 bg-blue-50 rounded">
            <p className="text-sm">
              <strong>Browser Info:</strong><br/>
              {navigator.userAgent}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}