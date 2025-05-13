import { Link, useLocation } from "wouter";
import { 
  Bell, Home, Menu, Shield, User, Search, Fish, 
  Compass, Cast, Map, Package, Plus, LogIn, Droplet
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

  // Define the main navigation items (removed Home, showing items evenly on both sides of the center button)
  const mainNavItems = [
    { id: 'creeks', label: 'Creeks', icon: Map, href: '/creeks' },
    // Middle position is reserved for the floating action button
    { id: 'casts', label: 'Casts', icon: Cast, href: '/casts' },
    { id: 'more', label: 'More', icon: Menu, href: '/menu' },
  ];
  
  // Define the expanded action menu items (quick actions when menu button is clicked)
  const expandedNavItems = [
    { id: 'lures', label: 'Lures', icon: Fish, href: '/lures' },
    { id: 'search', label: 'Search', icon: Search, href: '/search' },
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
          height: navExpanded ? 160 : 70
        }}
        transition={{ 
          type: "spring", 
          stiffness: 350, 
          damping: 30 
        }}
        onAnimationComplete={() => {
          // Remove any gap when animation completes
          if (!navExpanded) {
            document.body.style.paddingBottom = '70px';
          }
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
              className="w-full px-4 py-2 pb-4 flex justify-center gap-3 bg-gradient-to-b from-background/95 to-background border-t border-border/50 backdrop-blur-sm"
            >
              {isAuthenticated ? (
                <>
                  {/* Add Cast Button */}
                  <Link href="/create/cast">
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className="flex flex-col items-center justify-center p-3 rounded-lg bg-primary/90 text-primary-foreground hover:bg-primary"
                      onClick={() => setNavExpanded(false)}
                    >
                      <Plus className="h-4 w-4 mb-0.5" />
                      <span className="text-xs font-medium">Add Cast</span>
                    </motion.div>
                  </Link>
                  
                  {/* Add Creek Report */}
                  <Link href="/creek-report/new">
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className="flex flex-col items-center justify-center p-3 rounded-lg bg-blue-500/90 text-white hover:bg-blue-600"
                      onClick={() => setNavExpanded(false)}
                    >
                      <Droplet className="h-4 w-4 mb-0.5" />
                      <span className="text-xs font-medium">Creek Report</span>
                    </motion.div>
                  </Link>
                  
                  {/* Notifications */}
                  <Link href="/notifications">
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className={`
                        flex flex-col items-center justify-center p-3 rounded-lg relative
                        ${isActive('/notifications') 
                          ? 'bg-primary/15 text-primary' 
                          : 'bg-accent/40 hover:bg-accent/70 text-foreground'}
                        transition-all duration-200
                      `}
                      onClick={() => setNavExpanded(false)}
                    >
                      <Bell className="h-4 w-4 mb-0.5" />
                      <span className="text-xs font-medium">Alerts</span>
                      {unreadCount > 0 && (
                        <Badge className="absolute -top-0.5 -right-0.5 h-3.5 w-3.5 p-0 flex items-center justify-center bg-red-500 text-white text-[8px]">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </Badge>
                      )}
                    </motion.div>
                  </Link>
                </>
              ) : (
                <>
                  {/* Login Button for non-authenticated users */}
                  <Link href={`/login?ref=${encodeURIComponent(location)}`}>
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className="flex flex-col items-center justify-center p-3 px-5 rounded-lg bg-primary/90 text-primary-foreground hover:bg-primary"
                      onClick={() => setNavExpanded(false)}
                    >
                      <LogIn className="h-4 w-4 mb-0.5" />
                      <span className="text-xs font-medium">Sign In</span>
                    </motion.div>
                  </Link>
                  
                  {/* Register Button */}
                  <Link href={`/register?ref=${encodeURIComponent(location)}`}>
                    <motion.div
                      whileTap={{ scale: 0.95 }}
                      className="flex flex-col items-center justify-center p-3 px-5 rounded-lg bg-accent/60 hover:bg-accent/80"
                      onClick={() => setNavExpanded(false)}
                    >
                      <User className="h-4 w-4 mb-0.5" />
                      <span className="text-xs font-medium">Register</span>
                    </motion.div>
                  </Link>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main bottom bar with centered action button */}
        <div className="w-full bg-background border-t border-border h-[70px] relative">
          {/* Evenly spaced 4-column navigation grid */}
          <div className="grid grid-cols-4 h-full">
            {/* First nav item: Creeks */}
            <Link href={mainNavItems[0].href}>
              <motion.div
                whileTap={{ scale: 0.9 }}
                className={`
                  flex flex-col items-center justify-center h-full
                  ${isActive(mainNavItems[0].href) ? 'text-primary' : 'text-muted-foreground'}
                `}
              >
                <div 
                  className={`
                    p-1.5 rounded-full mb-0.5 transition-all duration-200
                    ${isActive(mainNavItems[0].href) ? 'bg-primary/10' : ''}
                  `}
                >
                  <Map className={`h-4 w-4 transition-all duration-200 ${isActive(mainNavItems[0].href) ? 'scale-110' : ''}`} />
                </div>
                <span className="text-[9px] font-medium">{mainNavItems[0].label}</span>
              </motion.div>
            </Link>
            
            {/* Second nav item: Action button placeholder */}
            <div className="flex items-center justify-center">
              {/* Empty space for the floating action button */}
            </div>
            
            {/* Third item: Casts */}
            <Link href={mainNavItems[1].href}>
              <motion.div
                whileTap={{ scale: 0.9 }}
                className={`
                  flex flex-col items-center justify-center h-full
                  ${isActive(mainNavItems[1].href) ? 'text-primary' : 'text-muted-foreground'}
                `}
              >
                <div 
                  className={`
                    p-1.5 rounded-full mb-0.5 transition-all duration-200
                    ${isActive(mainNavItems[1].href) ? 'bg-primary/10' : ''}
                  `}
                >
                  <Cast className={`h-4 w-4 transition-all duration-200 ${isActive(mainNavItems[1].href) ? 'scale-110' : ''}`} />
                </div>
                <span className="text-[9px] font-medium">{mainNavItems[1].label}</span>
              </motion.div>
            </Link>
            
            {/* Fourth item: More sheet trigger */}
            <Sheet>
              <SheetTrigger asChild>
                <motion.div
                  whileTap={{ scale: 0.9 }}
                  className="flex flex-col items-center justify-center h-full text-muted-foreground"
                >
                  <div className="p-1.5 rounded-full mb-0.5">
                    <Menu className="h-4 w-4" />
                  </div>
                  <span className="text-[9px] font-medium">More</span>
                </motion.div>
              </SheetTrigger>
              <SheetContent side="right" className="w-full max-w-sm p-0">
                <MobileMenu />
              </SheetContent>
            </Sheet>
          </div>

          {/* Centered floating action button - second column position */}
          <motion.button
            whileTap={{ scale: 0.9 }}
            animate={{ rotate: navExpanded ? 45 : 0 }}
            transition={{ duration: 0.3 }}
            onClick={toggleExpanded}
            onBlur={() => {
              // Close expanded menu when user taps elsewhere
              setTimeout(() => {
                if (navExpanded) setNavExpanded(false);
              }, 150); // Short delay to allow clicks to register
            }}
            className="absolute left-1/4 -translate-x-1/2 top-0 -translate-y-1/2 bg-primary shadow-lg rounded-full h-12 w-12 flex items-center justify-center border-2 border-background text-primary-foreground focus:outline-none z-10"
          >
            <Plus className="h-4 w-4" />
          </motion.button>
          
          {/* Admin panel button - positioned absolutely on the right if user is admin */}
          {user?.isAdmin && (
            <div className="absolute right-2 top-1">
              <Link href="/admin">
                <motion.div
                  whileTap={{ scale: 0.9 }}
                  className="flex items-center justify-center p-2 rounded-full bg-amber-100 text-amber-600"
                >
                  <Shield className="h-4 w-4" />
                </motion.div>
              </Link>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}