import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useProfile } from '@/hooks/use-profile';
import { useMenu, MenuItem } from '@/hooks/use-menu';
import * as LucideIcons from 'lucide-react';
import { Logo } from '@/components/ui/logo';
import BassCoinsDisplay from '@/components/bass-coins/bass-coins-display';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 400,
      damping: 25
    }
  }
};

function MobileMenu() {
  const { data: menuItems, isLoading, error } = useMenu('main');
  const { user, logout, isLoggedIn } = useUser();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [currentLocation] = useLocation();
  const [expandedCategory, setExpandedCategory] = useState<string | undefined>(undefined);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
      window.location.href = "/";
    } catch (error) {
      console.error("Logout failed:", error);
      toast({
        title: "Logout failed", 
        description: "There was a problem logging out. Please try again.",
        variant: "destructive"
      });
    }
  };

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
      {/* Header with Logo */}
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
              <BassCoinsDisplay compact={true} className="p-2 rounded-full shadow-sm hover:shadow-md transition-all duration-300" />
            </Link>
          )}
        </div>
        
        {/* User Profile Section */}
        <AnimatePresence>
          {isLoggedIn && user && (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="flex items-center p-3 rounded-2xl bg-card shadow-sm border-[0.5px] border-border/50"
            >
              <Avatar className="h-12 w-12 shadow-md border-2 border-primary/10">
                <AvatarImage
                  src={(user && user.avatarUrl) || profile?.avatarUrl || undefined}
                  alt={user.username || 'User'}
                  className="object-cover"
                />
                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10 text-primary-foreground font-bold">
                  {user.username ? user.username[0]?.toUpperCase() : 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col ml-3">
                <span className="font-semibold text-sm">{user.username || 'User'}</span>
                <span className="text-xs text-muted-foreground truncate max-w-[140px]">{user.email || ''}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Menu content */}
      <div className="flex-1 py-4 px-5 overflow-y-auto overflow-x-hidden" ref={menuRef}>
        <motion.div
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="space-y-4"
        >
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
                      <span className="text-xs font-medium text-center">{item.label}</span>
                    </motion.div>
                  </Link>
                );
              })}
            </div>
          </motion.div>

          {/* Auth Section */}
          <motion.div variants={itemVariants} className="pt-4">
            <div className="flex flex-col space-y-3">
              {isLoggedIn ? (
                <Button 
                  onClick={handleLogout}
                  variant="outline" 
                  className="w-full border-destructive/20 text-destructive hover:bg-destructive/10"
                >
                  <LucideIcons.LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </Button>
              ) : (
                <div className="space-y-2">
                  <Link href="/login">
                    <Button className="w-full">
                      <LucideIcons.LogIn className="mr-2 h-4 w-4" />
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/register">
                    <Button variant="outline" className="w-full">
                      <LucideIcons.UserPlus className="mr-2 h-4 w-4" />
                      Create Account
                    </Button>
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

export default MobileMenu;