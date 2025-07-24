// This comment ensures the JSX runtime is properly imported
import { useState } from "react";
import { Bell, Droplet, Heart, Trash2, Coins, Users, Info, MessageCircle, ThumbsUp } from "lucide-react";
import { formatDistance } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useNotifications, type Notification } from "@/hooks/use-notifications";

export function NotificationsDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, isLoading, unreadCount, markAsRead, markAllAsRead, deleteNotification } = useNotifications();

  // Get appropriate icon for notification type
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'system':
        return <Info className="h-4 w-4 text-gray-500" />;
      case 'creek_update':
        return <Droplet className="h-4 w-4 text-blue-600" />;
      case 'creek_favorite':
        return <Heart className="h-4 w-4 text-red-500" />;
      case 'creek_favorite_added':
        return <Heart className="h-4 w-4 text-red-500" />;
      case 'creek_updated':
        return <Droplet className="h-4 w-4 text-blue-600" />;
      case 'cast_liked':
        return <ThumbsUp className="h-4 w-4 text-green-500" />;
      case 'cast_commented':
        return <MessageCircle className="h-4 w-4 text-purple-500" />;
      case 'collection_follow':
        return <Users className="h-4 w-4 text-blue-500" />;
      case 'bass_coins':
        return <Coins className="h-4 w-4 text-yellow-500" />;
      default:
        return <Bell className="h-4 w-4 text-muted-foreground" />;
    }
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-[10px] font-medium text-white flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex justify-between items-center">
          <span>Notifications</span>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-auto text-xs text-muted-foreground hover:text-foreground"
              onClick={(e) => {
                e.preventDefault();
                markAllAsRead();
              }}
            >
              Mark all as read
            </Button>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <ScrollArea className="h-[400px] overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-muted-foreground">
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground">
              No notifications yet
            </div>
          ) : (
            <div className="space-y-2 p-2">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-lg ${
                    notification.read ? 'bg-background' : 'bg-muted'
                  } relative group hover:bg-accent/50 transition-colors`}
                  onClick={() => {
                    if (!notification.read) {
                      markAsRead(notification.id);
                    }
                  }}
                >
                  <div className="flex items-start gap-3">
                    {getNotificationIcon(notification.type)}
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {notification.title || notification.type.replace(/_/g, ' ')}
                      </p>
                      <p className="text-sm">{notification.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(() => {
                          try {
                            const date = new Date(notification.createdAt);
                            if (isNaN(date.getTime())) {
                              return 'Just now';
                            }
                            return formatDistance(date, new Date(), { addSuffix: true });
                          } catch (error) {
                            return 'Just now';
                          }
                        })()}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(notification.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive hover:text-destructive/80" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}