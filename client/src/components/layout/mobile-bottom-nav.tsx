import { Link, useLocation } from "wouter";
import { Bell, Home, Menu, Shield, User, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import MobileMenu from "./mobile-menu";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";

interface Notification {
  id: number;
  isRead: boolean;
}

export function MobileBottomNav() {
  const { user } = useUser();
  const [location] = useLocation();
  const isAuthenticated = user && user.id !== -1;
  
  // Query for notifications to show unread badge
  const { data: notifications } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
    queryFn: async () => {
      const res = await fetch('/api/notifications');
      if (!res.ok) throw new Error('Failed to fetch notifications');
      return res.json();
    },
    // Only fetch for authenticated users
    enabled: !!isAuthenticated,
  });

  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  // Don't render bottom nav on login/register pages
  if (location.includes("/login") || location.includes("/register")) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white dark:bg-background border-t h-14 flex items-center justify-around px-2">
      {/* Home button */}
      <Link href="/">
        <Button 
          variant="ghost" 
          size="icon" 
          className={`h-12 w-12 rounded-full ${location === "/" ? "bg-primary/10" : ""}`}
        >
          <Home className="h-5 w-5" />
        </Button>
      </Link>

      {/* Search button */}
      <Link href="/search">
        <Button 
          variant="ghost" 
          size="icon" 
          className={`h-12 w-12 rounded-full ${location.includes("/search") ? "bg-primary/10" : ""}`}
        >
          <Search className="h-5 w-5" />
        </Button>
      </Link>
      
      {isAuthenticated ? (
        <>
          {/* Notifications */}
          <Link href="/notifications">
            <Button 
              variant="ghost" 
              size="icon" 
              className={`h-12 w-12 rounded-full relative ${location.includes("/notifications") ? "bg-primary/10" : ""}`}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center bg-red-500 text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Badge>
              )}
            </Button>
          </Link>

          {/* Admin panel - only shown for admin users */}
          {user?.isAdmin && (
            <Link href="/admin">
              <Button 
                variant="ghost" 
                size="icon" 
                className={`h-12 w-12 rounded-full ${location.includes("/admin") ? "bg-amber-100" : ""}`}
              >
                <Shield className="h-5 w-5 text-amber-600" />
              </Button>
            </Link>
          )}

          {/* Profile */}
          <Link href="/profile">
            <Button 
              variant="ghost" 
              size="icon" 
              className={`h-12 w-12 rounded-full ${location.includes("/profile") ? "bg-primary/10" : ""}`}
            >
              <User className="h-5 w-5" />
            </Button>
          </Link>

          {/* Mobile menu */}
          <Sheet>
            <SheetTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-12 w-12 rounded-full"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:w-[300px] p-0">
              <MobileMenu />
            </SheetContent>
          </Sheet>
        </>
      ) : (
        <>
          {/* Login button for non-authenticated users */}
          <Link href={`/login?ref=${encodeURIComponent(location)}`}>
            <Button variant="default" className="rounded-full">
              Log In
            </Button>
          </Link>
        </>
      )}
    </div>
  );
}