import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/contexts/websocket-context';
import { useMobile } from '@/hooks/use-mobile';
import { apiRequest } from '@/lib/queryClient';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircleIcon, BellIcon, Smartphone, Wifi, WifiOff, Globe, Send } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useUser } from '@/hooks/use-user';

export function WebSocketNotificationTester() {
  const [message, setMessage] = useState('');
  const [userId, setUserId] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [activeTab, setActiveTab] = useState('self');
  const [notificationsReceived, setNotificationsReceived] = useState<any[]>([]);
  const { toast } = useToast();
  const { connected, lastMessage } = useWebSocket();
  const { deviceToken, deviceType, isMobileApp } = useMobile();
  const { user } = useUser();

  // Keep track of notifications received
  useEffect(() => {
    if (lastMessage?.type === 'notification') {
      setNotificationsReceived(prev => [
        lastMessage.notification,
        ...prev
      ].slice(0, 10)); // Keep last 10 notifications
    }
  }, [lastMessage]);

  const sendTestNotification = async () => {
    if (!message.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a message to send',
        variant: 'destructive',
      });
      return;
    }

    setIsSending(true);
    try {
      // For self notifications, use the existing endpoint
      if (activeTab === 'self') {
        const response = await fetch('/api/push-notification/test', {
          method: 'POST',
          body: JSON.stringify({ message }),
          headers: {
            'Content-Type': 'application/json',
          },
        }).then(res => res.json());

        if (response.success) {
          toast({
            title: 'Success',
            description: 'Test notification sent successfully',
            variant: 'default',
          });
          setMessage('');
        } else {
          toast({
            title: 'Warning',
            description: response.message || 'No active connections found',
            variant: 'destructive',
          });
        }
      } 
      // For specific user notifications
      else if (activeTab === 'user') {
        if (!userId) {
          toast({
            title: 'Error',
            description: 'Please enter a user ID',
            variant: 'destructive',
          });
          return;
        }
        
        const response = await fetch('/api/notifications/test/send', {
          method: 'POST',
          body: JSON.stringify({ 
            userId: parseInt(userId, 10), 
            message,
            type: 'test_message'
          }),
          headers: {
            'Content-Type': 'application/json',
          },
        }).then(res => res.json());

        if (response.success) {
          toast({
            title: 'Success',
            description: `Notification sent to user ${userId}`,
            variant: 'default',
          });
          setMessage('');
        } else {
          toast({
            title: 'Warning',
            description: response.message || 'No active connections found for that user',
            variant: 'destructive',
          });
        }
      }
      // For broadcast notifications
      else if (activeTab === 'broadcast') {
        const response = await fetch('/api/notifications/test/broadcast', {
          method: 'POST',
          body: JSON.stringify({ 
            message,
            type: 'broadcast_message'
          }),
          headers: {
            'Content-Type': 'application/json',
          },
        }).then(res => res.json());

        if (response.success) {
          toast({
            title: 'Success',
            description: response.message || 'Broadcast notification sent',
            variant: 'default',
          });
          setMessage('');
        } else {
          toast({
            title: 'Warning',
            description: response.message || 'Failed to broadcast notification',
            variant: 'destructive',
          });
        }
      }
    } catch (error) {
      console.error('Error sending test notification:', error);
      toast({
        title: 'Error',
        description: 'Failed to send test notification',
        variant: 'destructive',
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold mb-6">WebSocket Push Notification Tester</h1>
      
      {/* Connection Status Card */}
      <Card className="mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="text-xl flex items-center gap-2">
            {connected ? <Wifi className="h-5 w-5 text-green-500" /> : <WifiOff className="h-5 w-5 text-red-500" />}
            Connection Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={connected ? "outline" : "destructive"} className={connected ? "bg-green-100 text-green-800 hover:bg-green-200" : ""}>
                  {connected ? 'Connected' : 'Disconnected'}
                </Badge>
                <span className="text-sm text-muted-foreground">WebSocket Server</span>
              </div>
              
              {user ? (
                <div className="flex items-center gap-2">
                  <Badge variant="outline">User ID: {user.id}</Badge>
                  <span className="text-sm text-muted-foreground">Authenticated as {user.username || user.email}</span>
                </div>
              ) : (
                <div className="text-sm text-yellow-600">
                  Not authenticated - limited functionality available
                </div>
              )}
            </div>
            
            <div className="flex-1">
              {isMobileApp ? (
                <div className="flex items-start gap-2">
                  <Smartphone className="h-5 w-5 text-blue-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-blue-700">Mobile Device Detected</p>
                    <p className="text-blue-600 text-sm">Type: {deviceType}</p>
                    {deviceToken ? (
                      <p className="text-blue-600 text-xs truncate">
                        Push token registered: {deviceToken.substring(0, 10)}...
                      </p>
                    ) : (
                      <p className="text-yellow-600 text-xs">No push token registered</p>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <Globe className="h-5 w-5 text-gray-500 mt-0.5" />
                  <div>
                    <p className="font-medium">Web Browser</p>
                    <p className="text-sm text-muted-foreground">No push token available in web mode</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Send Notification Card */}
      <Card className="mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="text-xl flex items-center gap-2">
            <Send className="h-5 w-5" />
            Send Test Notification
          </CardTitle>
          <CardDescription>
            Test real-time notifications using WebSockets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="self" onValueChange={setActiveTab} value={activeTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="self">Self</TabsTrigger>
              <TabsTrigger value="user">Specific User</TabsTrigger>
              <TabsTrigger value="broadcast">Broadcast</TabsTrigger>
            </TabsList>
            
            <TabsContent value="self">
              <Alert className="mb-4">
                <AlertCircleIcon className="h-4 w-4" />
                <AlertTitle>Self Notification</AlertTitle>
                <AlertDescription>
                  Send a notification only to yourself through your current session.
                </AlertDescription>
              </Alert>
            </TabsContent>
            
            <TabsContent value="user">
              <Alert className="mb-4">
                <AlertCircleIcon className="h-4 w-4" />
                <AlertTitle>User Notification</AlertTitle>
                <AlertDescription>
                  Send a notification to a specific user by their ID.
                </AlertDescription>
              </Alert>
              
              <div className="space-y-2 mb-4">
                <label htmlFor="userId" className="text-sm font-medium">
                  User ID
                </label>
                <Input
                  id="userId"
                  placeholder="Enter user ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  type="number"
                />
              </div>
            </TabsContent>
            
            <TabsContent value="broadcast">
              <Alert className="mb-4">
                <AlertCircleIcon className="h-4 w-4" />
                <AlertTitle>Broadcast Notification</AlertTitle>
                <AlertDescription>
                  Send a notification to all connected users.
                </AlertDescription>
              </Alert>
            </TabsContent>
            
            <div className="space-y-2">
              <label htmlFor="message" className="text-sm font-medium">
                Notification Message
              </label>
              <Input
                id="message"
                placeholder="Enter your test message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
          </Tabs>
        </CardContent>
        <CardFooter>
          <Button 
            onClick={sendTestNotification} 
            disabled={isSending || !connected || (activeTab === 'user' && !userId) || !message}
            className="w-full"
          >
            {isSending ? 'Sending...' : `Send ${activeTab === 'broadcast' ? 'Broadcast' : activeTab === 'user' ? 'User' : 'Self'} Notification`}
          </Button>
        </CardFooter>
      </Card>
      
      {/* Received Notifications Card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xl flex items-center gap-2">
            <BellIcon className="h-5 w-5" />
            Received Notifications
          </CardTitle>
          <CardDescription>
            Last {notificationsReceived.length} notifications received via WebSocket
          </CardDescription>
        </CardHeader>
        <CardContent>
          {notificationsReceived.length > 0 ? (
            <div className="space-y-3">
              {notificationsReceived.map((notification, i) => (
                <div key={i} className="p-3 bg-slate-50 rounded-md">
                  <div className="flex justify-between">
                    <Badge variant="outline">{notification.type || 'notification'}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(notification.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="mt-2">{notification.message}</p>
                  {notification.data && (
                    <div className="mt-1 text-xs text-muted-foreground">
                      <details>
                        <summary>Additional data</summary>
                        <pre className="mt-1 bg-slate-100 p-2 rounded text-xs overflow-auto">
                          {JSON.stringify(notification.data, null, 2)}
                        </pre>
                      </details>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              No notifications received yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}