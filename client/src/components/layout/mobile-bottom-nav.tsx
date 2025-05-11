import { Link, useLocation } from "wouter";
import { 
  Bell, Home, Menu, Shield, User, Search, Fish, 
  Compass, Cast, Map, Package, Plus, LogIn
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import MobileMenu from "./mobile-menu";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { BassCoinsDisplay } from "@/components/ui/bass-coins-display";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Notification {
  id: number;
  isRead: boolean;
}

export function MobileBottomNav() {
  const { user, isLoggedIn } = useUser();
  const [location] = useLocation();
  const [navExpanded, setNavExpanded] = useState(false);
  const isAuthenticated = isLoggedIn && user?.id;
  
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

  // Define the main navigation items
  const mainNavItems = [
    { id: 'home', label: 'Home', icon: Home, href: '/' },
    { id: 'explore', label: 'Explore', icon: Compass, href: '/creeks' },
    { id: 'casts', label: 'Casts', icon: Cast, href: '/casts' },
    { id: 'search', label: 'Search', icon: Search, href: '/search' },
  ];
  
  // Get 3 additional items for the expanded nav
  const expandedNavItems = [
    { id: 'creeks', label: 'Creeks', icon: Map, href: '/creeks' },
    { id: 'lures', label: 'Lures', icon: Fish, href: '/lures' },
    { id: 'equipment', label: 'Equipment', icon: Package, href: '/equipment' },
  ];

  // Define the active tab
  const isActive = (href: string) => {
    if (href === '/') {
      return location === '/';
    }
    return location.startsWith(href);
  };

  const toggleExpanded = () => {
    setNavExpanded(!navExpanded);
  };

  return (
    <>
      {/* Animated background overlay when expanded */}
      <AnimatePresence>
        {navExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/30 z-40 md:hidden"
            onClick={() => setNavExpanded(false)}
          />
        )}
      </AnimatePresence>

      {/* Main bottom navigation */}
      <motion.div 
        className="fixed bottom-0 left-0 right-0 z-50 md:hidden flex flex-col items-center"
        animate={{ 
          height: navExpanded ? 180 : 70
        }}
        transition={{ 
          type: "spring", 
          stiffness: 350, 
          damping: 30 
        }}
      >
        {/* Expanded navigation items */}
        <AnimatePresence>
          {navExpanded && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="w-full px-4 py-3 grid grid-cols-3 gap-2 bg-gradient-to-b from-background/95 to-background border-t border-border/50 backdrop-blur-sm"
            >
              {expandedNavItems.map((item) => (
                <Link key={item.id} href={item.href}>
                  <motion.div
                    whileTap={{ scale: 0.95 }}
                    className={`
                      flex flex-col items-center justify-center p-3 rounded-xl
                      ${isActive(item.href) 
                        ? 'bg-primary/15 text-primary' 
                        : 'bg-accent/40 hover:bg-accent/70 text-foreground'}
                      transition-all duration-200
                    `}
                    onClick={() => setNavExpanded(false)}
                  >
                    <item.icon className="h-5 w-5 mb-1" />
                    <span className="text-xs font-medium">{item.label}</span>
                  </motion.div>
                </Link>
              ))}
              
              {isAuthenticated ? (
                <>
                  {/* Add Cast Button */}
                  <Link href="/create/cast">
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className="flex flex-col items-center justify-center p-3 rounded-xl bg-primary/90 text-primary-foreground hover:bg-primary"
                      onClick={() => setNavExpanded(false)}
                    >
                      <Plus className="h-5 w-5 mb-1" />
                      <span className="text-xs font-medium">Add Cast</span>
                    </motion.div>
                  </Link>
                  
                  {/* Notifications */}
                  <Link href="/notifications">
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className={`
                        flex flex-col items-center justify-center p-3 rounded-xl relative
                        ${isActive('/notifications') 
                          ? 'bg-primary/15 text-primary' 
                          : 'bg-accent/40 hover:bg-accent/70 text-foreground'}
                        transition-all duration-200
                      `}
                      onClick={() => setNavExpanded(false)}
                    >
                      <Bell className="h-5 w-5 mb-1" />
                      <span className="text-xs font-medium">Alerts</span>
                      {unreadCount > 0 && (
                        <Badge className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center bg-red-500 text-white text-[10px]">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Badge>
                      )}
                    </motion.div>
                  </Link>
                  
                  {/* Profile */}
                  <Link href="/profile">
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className={`
                        flex flex-col items-center justify-center p-3 rounded-xl
                        ${isActive('/profile') 
                          ? 'bg-primary/15 text-primary' 
                          : 'bg-accent/40 hover:bg-accent/70 text-foreground'}
                        transition-all duration-200
                      `}
                      onClick={() => setNavExpanded(false)}
                    >
                      <div className="relative mb-1">
                        <Avatar className="h-5 w-5">
                          <AvatarImage src={user?.avatarUrl || undefined} alt={user?.username || ''} />
                          <AvatarFallback className="text-xs bg-primary/20">
                            {user?.username?.[0]?.toUpperCase() || 'U'}
                          </AvatarFallback>
                        </Avatar>
                      </div>
                      <span className="text-xs font-medium">Profile</span>
                    </motion.div>
                  </Link>
                </>
              ) : (
                <>
                  {/* Login Button for non-authenticated users */}
                  <Link href={`/login?ref=${encodeURIComponent(location)}`}>
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className="flex flex-col items-center justify-center p-3 rounded-xl bg-primary/90 text-primary-foreground hover:bg-primary col-span-3"
                      onClick={() => setNavExpanded(false)}
                    >
                      <LogIn className="h-5 w-5 mb-1" />
                      <span className="text-xs font-medium">Sign In</span>
                    </motion.div>
                  </Link>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main bottom bar with centered menu button */}
        <div className="w-full bg-background border-t border-border h-[70px] relative flex items-center justify-between px-4">
          {/* Left side navigation items (first two) */}
          <div className="flex items-center justify-start gap-6 flex-1">
            {mainNavItems.slice(0, 2).map((item) => (
              <Link key={item.id} href={item.href}>
                <motion.div
                  whileTap={{ scale: 0.9 }}
                  className={`
                    flex flex-col items-center justify-center h-12 w-16
                    ${isActive(item.href) ? 'text-primary' : 'text-muted-foreground'}
                  `}
                >
                  <div 
                    className={`
                      p-2 rounded-full mb-1 transition-all duration-200
                      ${isActive(item.href) ? 'bg-primary/10' : ''}
                    `}
                  >
                    <item.icon className={`h-5 w-5 transition-all duration-200 ${isActive(item.href) ? 'scale-110' : ''}`} />
                  </div>
                  <span className="text-[10px] font-medium">{item.label}</span>
                </motion.div>
              </Link>
            ))}
          </div>

          {/* Center button to expand/collapse - positioned absolutely */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            animate={{ rotate: navExpanded ? 180 : 0 }}
            transition={{ duration: 0.3 }}
            onClick={toggleExpanded}
            className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 bg-primary shadow-lg rounded-full h-14 w-14 flex items-center justify-center border-4 border-background text-primary-foreground focus:outline-none z-10"
          >
            <Menu className="h-5 w-5" />
          </motion.button>

          {/* Right side navigation items (last two) */}
          <div className="flex items-center justify-end gap-6 flex-1">
            {mainNavItems.slice(2, 4).map((item) => (
              <Link key={item.id} href={item.href}>
                <motion.div
                  whileTap={{ scale: 0.9 }}
                  className={`
                    flex flex-col items-center justify-center h-12 w-16
                    ${isActive(item.href) ? 'text-primary' : 'text-muted-foreground'}
                  `}
                >
                  <div 
                    className={`
                      p-2 rounded-full mb-1 transition-all duration-200
                      ${isActive(item.href) ? 'bg-primary/10' : ''}
                    `}
                  >
                    <item.icon className={`h-5 w-5 transition-all duration-200 ${isActive(item.href) ? 'scale-110' : ''}`} />
                  </div>
                  <span className="text-[10px] font-medium">{item.label}</span>
                </motion.div>
              </Link>
            ))}
          </div>

          {/* Admin panel button and Sheet trigger - positioned absolutely on the far right */}
          <div className="absolute right-4 flex items-center gap-2">
            {user?.isAdmin && (
              <Link href="/admin">
                <motion.div
                  whileTap={{ scale: 0.9 }}
                  className={`
                    flex flex-col items-center justify-center h-12 w-12
                    ${isActive('/admin') ? 'text-amber-600' : 'text-muted-foreground'}
                  `}
                >
                  <div 
                    className={`
                      p-2 rounded-full mb-1 transition-all duration-200
                      ${isActive('/admin') ? 'bg-amber-100' : ''}
                    `}
                  >
                    <Shield className={`h-5 w-5 transition-all duration-200 ${isActive('/admin') ? 'scale-110 text-amber-600' : ''}`} />
                  </div>
                  <span className="text-[10px] font-medium">Admin</span>
                </motion.div>
              </Link>
            )}

            {/* Sheet trigger for full menu */}
            <Sheet>
              <SheetTrigger asChild>
                <motion.div
                  whileTap={{ scale: 0.9 }}
                  className="flex flex-col items-center justify-center h-12 w-12 text-muted-foreground"
                >
                  <div className="p-2 rounded-full mb-1">
                    <User className="h-5 w-5" />
                  </div>
                  <span className="text-[10px] font-medium">Menu</span>
                </motion.div>
              </SheetTrigger>
              <SheetContent side="right" className="w-full max-w-sm p-0">
                <MobileMenu />
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </motion.div>
    </>
  );
}