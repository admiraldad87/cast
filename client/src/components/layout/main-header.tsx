import { Link } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { useProfile } from "@/hooks/use-profile";
import {
  Menu,
  LogOut,
  Settings,
  ShieldAlert,
  Sun,
  Moon,
  Bell
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import MobileMenu from "./mobile-menu";
import { useMenu } from "@/hooks/use-menu";
import * as LucideIcons from "lucide-react";
import { BassCoinsDisplay } from "@/components/ui/bass-coins-display";
import { NotificationsDropdown } from "@/components/ui/notifications-dropdown";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTheme } from "@/hooks/use-theme";
import { useIsMobile } from "@/hooks/use-mobile";
import { useEffect, useState } from "react";

export default function MainHeader() {
  const { user, logout, isLoggedIn } = useUser();
  const { profile } = useProfile();
  const { data: headerMenuItems } = useMenu("header");
  const { theme, setTheme } = useTheme();
  const isMobile = useIsMobile();
  
  // State for scroll handling
  const [prevScrollPos, setPrevScrollPos] = useState(0);
  const [visible, setVisible] = useState(true);
  
  // Toggle between light and dark themes
  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };
  
  // Handle scroll event for header visibility on mobile
  useEffect(() => {
    if (!isMobile) {
      setVisible(true);
      return;
    }
    
    const handleScroll = () => {
      const currentScrollPos = window.scrollY;
      
      // Make the header visible when scrolling up or at the top
      const isVisible = prevScrollPos > currentScrollPos || currentScrollPos < 10;
      
      setPrevScrollPos(currentScrollPos);
      setVisible(isVisible);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [prevScrollPos, isMobile]);

  return (
    <header 
      className={`sticky transition-transform duration-300 top-0 h-14 z-50 w-full bg-white dark:bg-background border-b items-center ${
        isMobile && !visible ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      <div className="w-full flex px-4 items-center">
        {/* Mobile menu button - only show for authenticated users */}
        {isLoggedIn && (
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="mr-4 md:hidden">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-full sm:w-[540px] p-0">
              <MobileMenu />
            </SheetContent>
          </Sheet>
        )}

        {/* Logo */}
        <div className="flex items-center gap-2 mr-4">
          <Link
            href="/"
            className="flex items-center transition-transform hover:scale-105"
          >
            <img
              src="/assets/current-casts-logo.jpg"
              alt="Current Casts Logo"
              className="h-12 w-12 sm:h-14 sm:w-14 object-contain"
              loading="eager"
            />
          </Link>
        </div>

        {/* Header Menu Items - show for all users based on permissions */}
        <div className="flex items-center gap-4">
          {headerMenuItems?.map((item) => {
            // Debug log to see what's happening with permissions
            console.log(`Menu item "${item.label}" - permission level: ${item.permissionLevel}, user status:`, {
              isGuestUser: !isLoggedIn,
              isLoggedIn,
              hasCreatorProfile: !!profile,
              isAdmin: user?.isAdmin
            });
            
            // Handle different permission levels
            let shouldShow = false;
            
            if (item.permissionLevel === "guest") {
              // Guest items are visible to everyone
              shouldShow = true;
            } else if (item.permissionLevel === "user") {
              // User items are only visible to logged-in users
              shouldShow = isLoggedIn;
            } else if (item.permissionLevel === "creator") {
              // Creator items are only visible to users with creator profiles
              shouldShow = isLoggedIn && !!profile;
            } else if (item.permissionLevel === "admin") {
              // Admin items are only visible to admin users
              shouldShow = isLoggedIn && !!user?.isAdmin;
            }
            
            // Skip rendering if the user doesn't have permission
            if (!shouldShow) {
              return null;
            }
            
            const Icon = item.icon ? (LucideIcons as any)[item.icon] : null;
            return (
              <Link key={item.url} href={item.url}>
                <Button variant="ghost" className="gap-2">
                  {Icon && <Icon className="h-4 w-4" />}
                  {item.label}
                </Button>
              </Link>
            );
          })}
        </div>

        {/* User section - two different versions:
            1. For logged in users - full profile view
            2. For guests - just login button */}
        <div className="flex items-center gap-4 ml-auto">
          {isLoggedIn ? (
            <>
              {profile && (
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-orange-100/40 rounded-full">
                  <span className="text-sm font-medium text-green-700">
                    Creator
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <BassCoinsDisplay />
                <NotificationsDropdown />
                <div className="flex items-center gap-2">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 hover:bg-destructive/10"
                          onClick={handleLogout}
                        >
                          <LogOut className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Logout</p>
                      </TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Link href="/profile">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 hover:bg-primary/10"
                          >
                            <Settings className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Account Settings</p>
                      </TooltipContent>
                    </Tooltip>

                    {user && user.isAdmin && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Link href="/admin">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 hover:bg-amber-100"
                            >
                              <ShieldAlert className="h-4 w-4 text-amber-600" />
                            </Button>
                          </Link>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>Admin Panel</p>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </TooltipProvider>

                  <div className="text-right">
                    <p className="text-sm font-medium leading-none">
                      {user && user.username}
                    </p>
                    {profile && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {profile.creator_channel_name}
                      </p>
                    )}
                  </div>
                </div>

                <Link href="/profile">
                  <Avatar className="h-8 w-8 transition-transform hover:scale-105 shadow-md">
                    <AvatarImage
                      src={(user && user.avatarUrl) || profile?.avatarUrl || undefined}
                    />
                    <AvatarFallback className="bg-orange-100/40 text-green-700">
                      {user && user.username ? user.username[0]?.toUpperCase() : 'G'}
                    </AvatarFallback>
                  </Avatar>
                </Link>
              </div>
            </>
          ) : (
            // Guest header - simplified with just the login button
            <div className="ml-auto flex items-center gap-2">
              <Link href={`/login?mode=register&ref=${encodeURIComponent(window.location.pathname)}`}>
                <Button
                  variant="outline"
                  className="mr-2"
                >
                  Register
                </Button>
              </Link>
              <Link
                href={`/login?ref=${encodeURIComponent(window.location.pathname)}`}
              >
                <Button
                  variant="default"
                  className="bg-orange-100/40 text-green-700 hover:bg-orange-200/40 hover:text-green-800"
                >
                  Log In
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
