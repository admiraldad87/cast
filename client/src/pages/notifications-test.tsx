import React from 'react';
import { WebSocketNotificationTester } from '@/components/notifications/websocket-notification-tester';
import { useUser } from '@/hooks/use-user';

export default function NotificationsTestPage() {
  const { user } = useUser();
  
  return (
    <div className="container py-8">
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold mb-2">WebSocket Notification Test</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            This page allows you to test sending real-time notifications through WebSockets. 
            You can use this to verify the mobile app integration is working correctly.
          </p>
        </div>
        
        {!user ? (
          <div className="bg-yellow-100 text-yellow-800 p-4 rounded-md max-w-md mx-auto">
            <p className="font-semibold">You need to be logged in to test notifications</p>
            <p className="text-sm">Please sign in to use this feature.</p>
          </div>
        ) : (
          <div className="max-w-md mx-auto">
            <div className="mb-4 p-4 bg-blue-50 rounded-md">
              <p className="text-sm text-blue-700">
                <strong>Current user:</strong> {user.username} (ID: {user.id})
              </p>
              <p className="text-xs text-blue-600 mt-1">
                Notifications will be sent to this user account
              </p>
            </div>
            <WebSocketNotificationTester />
          </div>
        )}
        
        <div className="border-t pt-8 max-w-2xl mx-auto">
          <h2 className="text-xl font-semibold mb-4">How It Works</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium">WebSocket Connection</h3>
              <p className="text-sm text-gray-600">
                When you log in, a WebSocket connection is established between your browser and the server.
                This enables real-time bidirectional communication.
              </p>
            </div>
            
            <div>
              <h3 className="font-medium">Mobile Integration</h3>
              <p className="text-sm text-gray-600">
                The mobile app uses the same WebSocket connection to receive push notifications.
                This allows notifications to be delivered instantly to both web and mobile users.
              </p>
            </div>
            
            <div>
              <h3 className="font-medium">Testing</h3>
              <p className="text-sm text-gray-600">
                When you send a test notification, it will be received by any active connections for your user account,
                including the mobile app if you're logged in there.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}