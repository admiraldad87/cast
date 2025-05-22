import React from 'react';
import { Link, useLocation } from 'wouter';
import { useMenu } from '@/hooks/use-menu';
import { Button } from '@/components/ui/button';
import * as LucideIcons from 'lucide-react';
import type { MenuItem } from '@/hooks/use-menu';
import { useUser } from '@/hooks/use-user';
import { useProfile } from '@/hooks/use-profile';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import Logo from '@/components/logo';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { BassCoinsDisplay } from '@/components/ui/bass-coins-display';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 24 }
  }
};

export default function MobileMenu() {
  const { data: menuItems, isLoading, error } = useMenu('main');
  const { user, logout, isLoggedIn } = useUser();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [currentLocation] = useLocation();
  const [expandedCategory, setExpandedCategory] = useState<string | undefined>(undefined);
  const menuRef = useRef<HTMLDivElement>(null);

  // Add a direct creek management link for admin users
  const adminLinks = [
    { id: 'creek-management', label: 'Creek Management', url: '/admin/creeks', icon: 'Droplets' },
    { id: 'roadmap-management', label: 'Roadmap Management', url: '/admin/roadmap', icon: 'Map' },
    { id: 'lure-management', label: 'Lure Management', url: '/admin/lures', icon: 'Fish' }
  ];

  // User profile links with categories
  const userCategories = [
    { 
      id: 'account', 
      label: 'My Account', 
      icon: 'User',
      items: [
        { id: 'profile', label: 'Profile', url: '/profile', icon: 'UserCircle' },
        { id: 'settings', label: 'Settings', url: '/profile/settings', icon: 'Settings' }
      ]
    },
    { 
      id: 'fishing', 
      label: 'Fishing Activity', 
      icon: 'Fish',
      items: [
        { id: 'casts', label: 'My Casts', url: '/profile/casts', icon: 'Cast' },
        { id: 'favorites', label: 'Favorites', url: '/profile/favorites', icon: 'Heart' },
        { id: 'collections', label: 'Collections', url: '/collections', icon: 'BookmarkCheck' }
      ]
    },
    { 
      id: 'creeks', 
      label: 'Creek Explorer', 
      icon: 'Droplets',
      items: [
        { id: 'my-creeks', label: 'My Creeks', url: '/profile/creeks', icon: 'Map' },
        { id: 'saved-locations', label: 'Saved Locations', url: '/saved-locations', icon: 'MapPin' },
        { id: 'reports', label: 'Creek Reports', url: '/creeks/reports', icon: 'FileBarChart' }
      ]
    },
    { 
      id: 'rewards', 
      label: 'Rewards', 
      icon: 'Award',
      items: [
        { id: 'bass-coins', label: 'Bass Coins', url: '/bass-coins', icon: 'Coins' },
        { id: 'achievements', label: 'Achievements', url: '/achievements', icon: 'Trophy' }
      ]
    }
  ];

  // Effect to scroll currently active menu item into view
  useEffect(() => {
    if (menuRef.current) {
      const activeItem = menuRef.current.querySelector('.active-menu-item');
      if (activeItem) {
        activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [currentLocation, expandedCategory]);
  
  const handleLogout = async () => {
    console.log("🔴 Mobile logout button clicked!");
    try {
      console.log("🔄 Attempting logout...");
      await logout();
      console.log("✅ Logout successful");
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
      // Force redirect to home page after logout
      window.location.href = "/";
    } catch (error) {
      console.error("❌ Logout failed:", error);
      toast({
        title: "Logout failed", 
        description: "There was a problem logging out. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Check if URL is active for styling
  const isActive = (url: string) => {
    return currentLocation === url || currentLocation.startsWith(`${url}/`);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full bg-gradient-to-br from-background to-muted">
        <div className="p-6 flex justify-center items-center h-full">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  if (error || !menuItems) {
    return (
      <div className="flex flex-col h-full bg-gradient-to-br from-background to-muted">
        <div className="p-6">
          <div className="text-center p-6 rounded-lg bg-destructive/10">
            <LucideIcons.AlertTriangle className="h-10 w-10 text-destructive mx-auto mb-2" />
            <h1 className="text-lg font-semibold">Menu Unavailable</h1>
            <p className="text-sm text-muted-foreground mt-2">Please try again later</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-background to-muted overflow-hidden">
      {/* Header with Logo and User Profile */}
      <motion.div 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        className="relative p-5 after:absolute after:bottom-0 after:left-6 after:right-6 after:h-px after:bg-gradient-to-r after:from-transparent after:via-border after:to-transparent"
      >
        <div className="flex items-center justify-between mb-5">
          <Logo size="medium" asLink={false} />
          {isLoggedIn && (
            <Link href="/bass-coins">
              <div className="relative">
                <BassCoinsDisplay compact={true} className="p-2 rounded-full shadow-sm hover:shadow-md transition-all duration-300" />
                <motion.div 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.5, type: 'spring' }}
                  className="absolute -bottom-1 -right-1 h-3 w-3 bg-primary rounded-full"
                />
              </div>
            </Link>
          )}
        </div>
        
        {/* User Profile Section with animated presence */}
        <AnimatePresence>
          {isLoggedIn && user && (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="flex items-center p-3 rounded-2xl bg-card shadow-sm border-[0.5px] border-border/50"
            >
              <Avatar className="h-14 w-14 shadow-md border-2 border-primary/10">
                <AvatarImage
                  src={(user && user.avatarUrl) || profile?.avatarUrl || undefined}
                  alt={user.username || 'User'}
                  className="object-cover"
                />
                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10 text-primary-foreground font-bold text-lg">
                  {user.username ? user.username[0]?.toUpperCase() : 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col ml-3">
                <span className="font-semibold text-base">{user.username || 'User'}</span>
                <span className="text-xs text-muted-foreground truncate max-w-[140px]">{user.email || ''}</span>
                <div className="flex mt-1 items-center gap-2">
                  <Badge variant="outline" className="text-[10px] h-4 px-1.5 border-primary/20 bg-primary/5">
                    <LucideIcons.Award className="h-2.5 w-2.5 mr-1 text-primary" />
                    Level {profile?.level_id || 1}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] h-4 px-1.5 border-primary/20 bg-primary/5">
                    <LucideIcons.UserCheck className="h-2.5 w-2.5 mr-1 text-primary" />
                    {profile?.creator_type || 'Fisher'}
                  </Badge>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Menu content with smooth scrolling */}
      <div className="flex-1 py-4 px-5 overflow-y-auto overflow-x-hidden hide-scrollbar" ref={menuRef}>
        <motion.div
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="space-y-5"
        >
          {/* User Categories Accordion */}
          {isLoggedIn && (
            <motion.div variants={itemVariants} className="mb-6">
              <Accordion
                type="single"
                collapsible
                value={expandedCategory || undefined}
                onValueChange={setExpandedCategory}
                className="space-y-2"
              >
                {userCategories.map((category) => (
                  <AccordionItem 
                    key={category.id} 
                    value={category.id}
                    className="border-none bg-accent/30 rounded-xl overflow-hidden mb-2"
                  >
                    <AccordionTrigger className="px-4 py-3 text-sm font-medium hover:no-underline hover:bg-accent/50 transition-all">
                      <div className="flex items-center">
                        {(LucideIcons as any)[category.icon] && (
                          <div className="bg-background rounded-full p-2 mr-3">
                            {React.createElement((LucideIcons as any)[category.icon], { className: "h-5 w-5 text-primary" })}
                          </div>
                        )}
                        {category.label}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-2 pt-1 pb-2">
                      <div className="space-y-1 pl-2">
                        {category.items.map((item) => (
                          <Link key={item.id} href={item.url}>
                            <motion.div
                              whileTap={{ scale: 0.98 }}
                              className={`flex items-center p-2.5 text-sm rounded-lg transition-all duration-200 ${
                                isActive(item.url) 
                                  ? 'bg-primary/15 text-primary font-medium active-menu-item' 
                                  : 'hover:bg-primary/5'
                              }`}
                            >
                              {(LucideIcons as any)[item.icon] && 
                                React.createElement(
                                  (LucideIcons as any)[item.icon], 
                                  { className: `h-4 w-4 mr-3 ${isActive(item.url) ? 'text-primary' : 'text-foreground/70'}` }
                                )
                              }
                              {item.label}
                              {item.id === 'bass-coins' && (
                                <div className="ml-auto">
                                  <BassCoinsDisplay compact={true} className="text-xs" />
                                </div>
                              )}
                            </motion.div>
                          </Link>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </motion.div>
          )}
          
          {/* Main Menu */}
          <motion.div variants={itemVariants}>
            <h3 className="text-sm font-semibold px-2 py-1 text-muted-foreground mb-3">
              <LucideIcons.Compass className="h-4 w-4 inline-block mr-2" />
              EXPLORE
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {menuItems.map((item: MenuItem) => {
                const Icon = item.icon && (LucideIcons as Record<string, any>)[item.icon] ? 
                  (LucideIcons as Record<string, any>)[item.icon] : LucideIcons.ExternalLink;

                return (
                  <Link key={item.id} href={item.url}>
                    <motion.div
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className={`flex flex-col items-center justify-center p-4 rounded-xl transition-all duration-200 ${
                        isActive(item.url) 
                          ? 'bg-primary/20 text-primary shadow-sm' 
                          : 'bg-card hover:bg-accent/50 border border-border/50'
                      }`}
                    >
                      <div className={`rounded-full p-3 mb-2 ${isActive(item.url) ? 'bg-primary/10' : 'bg-accent/50'}`}>
                        <Icon className={`h-5 w-5 ${isActive(item.url) ? 'text-primary' : 'text-foreground/70'}`} />
                      </div>
                      <span className="text-xs font-medium">{item.label}</span>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </motion.div>

          {/* Admin Panel */}
          {user && user.isAdmin && (
            <motion.div variants={itemVariants} className="mt-6">
              <div className="flex items-center justify-between px-2 mb-3">
                <h3 className="text-sm font-semibold text-amber-600 flex items-center">
                  <LucideIcons.Shield className="h-4 w-4 mr-2 text-amber-600" />
                  ADMIN PANEL
                </h3>
                <Badge variant="outline" className="bg-amber-100/50 text-amber-700 border-amber-300/50 text-[10px]">
                  Staff
                </Badge>
              </div>
              <div className="bg-gradient-to-br from-amber-50 to-transparent p-3 rounded-xl border border-amber-200/30">
                <div className="space-y-1">
                  {adminLinks.map((item) => {
                    const Icon = (LucideIcons as any)[item.icon];
                    return (
                      <Link key={item.id} href={item.url}>
                        <motion.div
                          whileTap={{ scale: 0.97 }}
                          className={`flex items-center p-2.5 text-sm rounded-lg transition-all duration-200 ${
                            isActive(item.url) 
                              ? 'bg-amber-100 text-amber-800 font-medium' 
                              : 'hover:bg-amber-50/80 text-amber-700'
                          }`}
                        >
                          {Icon && <Icon className="h-4 w-4 mr-3" />}
                          {item.label}
                        </motion.div>
                      </Link>
                    );
                  })}
                  <Link href="/admin">
                    <motion.div
                      whileTap={{ scale: 0.97 }}
                      className="flex items-center justify-center p-2 mt-2 text-sm font-medium bg-amber-100/50 hover:bg-amber-100 text-amber-700 rounded-lg transition-all duration-200"
                    >
                      <LucideIcons.LayoutDashboard className="h-4 w-4 mr-2" />
                      Admin Dashboard
                    </motion.div>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
          
          {/* Login/Logout Section */}
          <motion.div variants={itemVariants} className="mt-6">
            <div className="pt-4 relative after:absolute after:top-0 after:left-12 after:right-12 after:h-px after:bg-gradient-to-r after:from-transparent after:via-border after:to-transparent">
              {isLoggedIn ? (
                <motion.div
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  <Button
                    variant="outline"
                    className="w-full flex items-center justify-center p-6 h-auto border-destructive/20 hover:border-destructive/40 hover:bg-destructive/5" 
                    onClick={handleLogout}
                  >
                    <LucideIcons.LogOut className="mr-2 h-4 w-4 text-destructive" />
                    <span className="text-destructive">Sign Out</span>
                  </Button>
                </motion.div>
              ) : (
                <div className="flex flex-col space-y-2">
                  <Link href="/login">
                    <motion.div
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <Button className="w-full bg-primary/90 hover:bg-primary">
                        <LucideIcons.LogIn className="mr-2 h-4 w-4" />
                        Sign In
                      </Button>
                    </motion.div>
                  </Link>
                  <Link href="/register">
                    <motion.div
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <Button variant="outline" className="w-full">
                        <LucideIcons.UserPlus className="mr-2 h-4 w-4" />
                        Create Account
                      </Button>
                    </motion.div>
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}