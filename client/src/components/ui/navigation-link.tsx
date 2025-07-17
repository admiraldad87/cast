import React from 'react';
import { Bell } from 'lucide-react';

export default function NotificationSettingsLink() {
  return (
    <a 
      href="/notification-settings" 
      className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent rounded-md transition-colors"
    >
      <Bell className="h-4 w-4" />
      Notification Settings
    </a>
  );
}