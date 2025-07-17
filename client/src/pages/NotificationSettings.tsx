import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import PushNotificationSetup from '@/components/PushNotificationSetup';
import { Bell } from 'lucide-react';

export default function NotificationSettings() {
  return (
    <div className="container max-w-4xl mx-auto py-8 px-4 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Bell className="h-8 w-8" />
          Notification Settings
        </h1>
        <p className="text-lg text-muted-foreground">
          Manage your push notifications for weather alerts, creek reports, and community updates.
        </p>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Push Notifications</CardTitle>
            <CardDescription>
              Get instant notifications on your device for important updates and alerts.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <PushNotificationSetup />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Email Notifications</CardTitle>
            <CardDescription>
              Configure which updates you'd like to receive via email as a backup.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Email notifications are coming soon. For now, push notifications provide the fastest alerts.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weather Alert Zones</CardTitle>
            <CardDescription>
              Weather alerts are automatically sent for areas where you have favorite creeks.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                To customize which areas you receive weather alerts for, add or remove creeks from your favorites.
                Weather alerts will be sent for severe weather conditions in those areas.
              </p>
              <div className="flex gap-2">
                <a 
                  href="/creeks" 
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
                >
                  Manage Creek Favorites
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notification History</CardTitle>
            <CardDescription>
              View recent notifications you've received.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Notification history is coming soon. You can view your general notifications on the main site.
              </p>
              <div className="flex gap-2">
                <a 
                  href="/notifications" 
                  className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
                >
                  View Notifications
                </a>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}