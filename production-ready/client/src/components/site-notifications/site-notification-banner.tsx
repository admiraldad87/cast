import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { SiteNotification, useSiteNotifications } from "@/contexts/site-notifications-context";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const SiteNotificationBanner = () => {
  const { notifications, dismissNotification } = useSiteNotifications();
  const [visibleNotifications, setVisibleNotifications] = useState<SiteNotification[]>([]);

  // Sort notifications by priority (highest first) and then by creation date (newest first)
  useEffect(() => {
    if (notifications.length > 0) {
      const sorted = [...notifications].sort((a, b) => {
        // First sort by priority (higher priority comes first)
        if (a.priority !== b.priority) {
          return b.priority - a.priority;
        }
        // Then sort by creation date (newer comes first)
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      setVisibleNotifications(sorted);
    } else {
      setVisibleNotifications([]);
    }
  }, [notifications]);

  const handleDismiss = async (id: number) => {
    try {
      await dismissNotification(id);
      // Optimistically update the UI
      setVisibleNotifications(prev => prev.filter(notification => notification.id !== id));
    } catch (error) {
      console.error("Error dismissing notification:", error);
    }
  };

  if (visibleNotifications.length === 0) {
    return null;
  }

  return (
    <div className="w-full">
      {visibleNotifications.map((notification) => (
        <div
          key={notification.id}
          className={cn(
            "relative px-4 py-3 mb-2 rounded-md shadow-sm",
            "flex items-center justify-between"
          )}
          style={{ backgroundColor: notification.bgColor || "#FFF9C4" }}
        >
          <div className="flex-1 mr-4">
            <p className="text-sm font-medium text-gray-900">{notification.message}</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-gray-500 hover:text-gray-900"
            onClick={() => handleDismiss(notification.id)}
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
    </div>
  );
};

export default SiteNotificationBanner;