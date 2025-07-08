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

  // Define the main navigation items for a 4-column layout - these will be displayed evenly
  const mainNavItems = [
    { id: 'creeks', label: 'Creeks', icon: Map, href: '/creeks' },
    { id: 'lures', label: 'Lures', icon: Fish, href: '/lures' },
    { id: 'casts', label: 'Casts', icon: Cast, href: '/casts' },
    { id: 'more', label: 'More', icon: Menu, href: '/menu' },
  ];
  
  // Define the expanded action menu items (quick actions when + button is clicked)
  const expandedNavItems = [
    { id: 'add-cast', label: 'Add Cast', icon: Cast, href: '/add-cast' },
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

        {/* Main bottom bar with 4 equal columns and centered floating action button */}
        <div className="w-full bg-background border-t border-border h-[70px] relative">
          {/* True 4-column layout with adjusted spacing for 2nd and 3rd items */}
          <div className="grid grid-cols-4 h-full">
            {mainNavItems.map((item, index) => {
              // For the More menu item (last item), render with Sheet trigger
              if (index === mainNavItems.length - 1) {
                return (
                  <Sheet key={item.id}>
                    <SheetTrigger asChild>
                      <motion.div
                        whileTap={{ scale: 0.9 }}
                        className="flex flex-col items-center justify-center h-full text-muted-foreground"
                      >
                        <div className="p-1.5 rounded-full mb-0.5">
                          <item.icon className="h-4 w-4" />
                        </div>
                        <span className="text-[9px] font-medium">{item.label}</span>
                      </motion.div>
                    </SheetTrigger>
                    <SheetContent side="right" className="w-full max-w-sm p-0">
                      <MobileMenu />
                    </SheetContent>
                  </Sheet>
                );
              }
              
              // Adjust position for 2nd icon (index 1) - shift left by 15px
              if (index === 1) {
                return (
                  <Link key={item.id} href={item.href}>
                    <motion.div
                      whileTap={{ scale: 0.9 }}
                      className={`
                        flex flex-col items-center justify-center h-full
                        ${isActive(item.href) ? 'text-primary' : 'text-muted-foreground'}
                      `}
                      style={{ transform: 'translateX(-15px)' }}
                    >
                      <div 
                        className={`
                          p-1.5 rounded-full mb-0.5 transition-all duration-200
                          ${isActive(item.href) ? 'bg-primary/10' : ''}
                        `}
                      >
                        <item.icon className={`h-4 w-4 transition-all duration-200 ${isActive(item.href) ? 'scale-110' : ''}`} />
                      </div>
                      <span className="text-[9px] font-medium">{item.label}</span>
                    </motion.div>
                  </Link>
                );
              }
              
              // Adjust position for 3rd icon (index 2) - shift right by 15px
              if (index === 2) {
                return (
                  <Link key={item.id} href={item.href}>
                    <motion.div
                      whileTap={{ scale: 0.9 }}
                      className={`
                        flex flex-col items-center justify-center h-full
                        ${isActive(item.href) ? 'text-primary' : 'text-muted-foreground'}
                      `}
                      style={{ transform: 'translateX(15px)' }}
                    >
                      <div 
                        className={`
                          p-1.5 rounded-full mb-0.5 transition-all duration-200
                          ${isActive(item.href) ? 'bg-primary/10' : ''}
                        `}
                      >
                        <item.icon className={`h-4 w-4 transition-all duration-200 ${isActive(item.href) ? 'scale-110' : ''}`} />
                      </div>
                      <span className="text-[9px] font-medium">{item.label}</span>
                    </motion.div>
                  </Link>
                );
              }
              
              // For remaining nav items, render as normal
              return (
                <Link key={item.id} href={item.href}>
                  <motion.div
                    whileTap={{ scale: 0.9 }}
                    className={`
                      flex flex-col items-center justify-center h-full
                      ${isActive(item.href) ? 'text-primary' : 'text-muted-foreground'}
                    `}
                  >
                    <div 
                      className={`
                        p-1.5 rounded-full mb-0.5 transition-all duration-200
                        ${isActive(item.href) ? 'bg-primary/10' : ''}
                      `}
                    >
                      <item.icon className={`h-4 w-4 transition-all duration-200 ${isActive(item.href) ? 'scale-110' : ''}`} />
                    </div>
                    <span className="text-[9px] font-medium">{item.label}</span>
                  </motion.div>
                </Link>
              );
            })}
          </div>

          {/* Centered floating action button with improved positioning */}
          <div className="absolute inset-x-0 top-0 flex justify-center z-10">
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
              className="absolute -translate-y-1/2 mt-3 bg-primary shadow-lg rounded-full h-12 w-12 flex items-center justify-center border-2 border-background text-primary-foreground focus:outline-none"
            >
              <Plus className="h-4 w-4" />
            </motion.button>
          </div>
          
          {/* Admin panel button - positioned absolutely on the right if user is admin */}
          {user?.isAdmin && (
            <div className="absolute right-2 top-4">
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