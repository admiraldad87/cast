import { useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistance } from "date-fns";
import { Bell, ChevronLeft, Coins, Droplet, Heart, Info, Trash2, Users } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { Link } from "wouter";
import { Notification } from "@/types/notification";

export default function NotificationsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: notifications, isLoading } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
    queryFn: async () => {
      const res = await fetch('/api/notifications');
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json();
    },
  });

  // Mark all notifications as read when the page is loaded
  useEffect(() => {
    if (notifications && notifications.length > 0) {
      const unreadIds = notifications
        .filter(n => !n.isRead)
        .map(n => n.id);
      
      if (unreadIds.length > 0) {
        markAsRead(unreadIds);
      }
    }
  }, [notifications]);

  const markAsRead = async (notificationIds: number[]) => {
    try {
      const res = await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds }),
      });

      if (!res.ok) throw new Error('Failed to mark notifications as read');

      // Refresh notifications after marking as read
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to mark notifications as read",
        variant: "destructive",
      });
    }
  };

  const deleteNotification = async (notificationId: number) => {
    try {
      const res = await fetch(`/api/notifications/${notificationId}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to delete notification');

      // Refresh notifications after deletion
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });

      toast({
        title: "Success",
        description: "Notification deleted",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete notification",
        variant: "destructive",
      });
    }
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'collection_follow':
        return <Users className="h-5 w-5 text-blue-500" />;
      case 'bass_coins':
        return <Coins className="h-5 w-5 text-yellow-500" />;
      case 'system':
        return <Info className="h-5 w-5 text-gray-500" />;
      case 'creek_update':
        return <Droplet className="h-5 w-5 text-blue-600" />;
      case 'creek_favorite':
        return <Heart className="h-5 w-5 text-red-500" />;
      case 'creek_favorite_added':
        return <Heart className="h-5 w-5 text-red-500" />;
      case 'creek_updated':
        return <Droplet className="h-5 w-5 text-blue-600" />;
      default:
        return <Bell className="h-5 w-5 text-muted-foreground" />;
    }
  };

  return (
    <div className="container max-w-md mx-auto p-4 pt-20 pb-24">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Link href="/">
            <Button variant="ghost" size="icon" className="mr-2">
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Notifications</h1>
        </div>
        <Link href="/notification-preferences">
          <Button variant="outline" size="sm">
            Settings
          </Button>
        </Link>
      </div>
      
      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <p className="text-muted-foreground">Loading notifications...</p>
        </div>
      ) : notifications?.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-60">
          <p className="text-muted-foreground mb-2">No notifications yet</p>
          <p className="text-sm text-center text-muted-foreground max-w-xs">
            When you receive notifications about new followers, Bass Coins, or system updates, they'll appear here.
          </p>
        </div>
      ) : (
        <ScrollArea className="h-[calc(100vh-200px)]">
          <div className="space-y-3">
            {notifications?.map((notification) => (
              <div
                key={notification.id}
                className="p-4 rounded-lg bg-card shadow-sm border relative group"
              >
                <div className="flex items-start gap-3">
                  {getNotificationIcon(notification.type)}
                  <div className="flex-1">
                    <p className="text-sm">{notification.message}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDistance(new Date(notification.createdAt), new Date(), { addSuffix: true })}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={() => deleteNotification(notification.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}