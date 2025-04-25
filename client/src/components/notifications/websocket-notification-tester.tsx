import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useWebSocket } from '@/contexts/websocket-context';
import { useMobile } from '@/hooks/use-mobile';
import { apiRequest } from '@/lib/queryClient';

export function WebSocketNotificationTester() {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const { toast } = useToast();
  const { connected } = useWebSocket();
  const { deviceToken, deviceType, isMobileApp } = useMobile();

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
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Notification Tester</CardTitle>
        <CardDescription>
          Send a test notification through WebSockets
          {connected ? (
            <span className="text-green-500 ml-2">(Connected)</span>
          ) : (
            <span className="text-red-500 ml-2">(Disconnected)</span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {isMobileApp && (
            <div className="bg-blue-50 p-3 rounded-md text-sm space-y-1">
              <p className="font-medium text-blue-700">Mobile Device Detected</p>
              <p className="text-blue-600">Type: {deviceType}</p>
              {deviceToken ? (
                <p className="text-blue-600 text-xs truncate">
                  Push token registered: {deviceToken.substring(0, 10)}...
                </p>
              ) : (
                <p className="text-yellow-600 text-xs">No push token registered</p>
              )}
            </div>
          )}
          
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
        </div>
      </CardContent>
      <CardFooter>
        <Button 
          onClick={sendTestNotification} 
          disabled={isSending || !connected}
          className="w-full"
        >
          {isSending ? 'Sending...' : 'Send Test Notification'}
        </Button>
      </CardFooter>
    </Card>
  );
}