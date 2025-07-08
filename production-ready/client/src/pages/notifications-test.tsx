import React from 'react';
import { PageTitle } from '@/components/layout/page-title';
import { WebSocketNotificationTester } from '@/components/notifications/websocket-notification-tester';

export default function NotificationsTestPage() {
  return (
    <div>
      <PageTitle 
        title="Push Notifications Tester" 
        description="Test real-time notifications via WebSockets including mobile device push notifications." 
      />
      <WebSocketNotificationTester />
    </div>
  );
}