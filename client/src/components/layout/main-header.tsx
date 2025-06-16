import { Link } from "wouter";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useUser } from "@/hooks/use-user";
import { useProfile } from "@/hooks/use-profile";
import Logo from "@/components/logo";
import {
  Menu,
  LogOut,
  Settings,
  ShieldAlert,
  Sun,
  Moon,
  Bell,
  Fish,
  Home
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import MobileMenu from "./mobile-menu";
import { useMenu } from "@/hooks/use-menu";
import * as LucideIcons from "lucide-react";
import * as BsIcons from "react-icons/bs";
import * as FaIcons from "react-icons/fa";
import * as SiIcons from "react-icons/si";
import * as RiIcons from "react-icons/ri";
import * as IoIcons from "react-icons/io5";
import * as AiIcons from "react-icons/ai";
import * as TbIcons from "react-icons/tb";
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
      className={`sticky transition-transform duration-300 top-0 h-14 z-50 w-full bg-header border-header-border text-header-foreground items-center ${
        isMobile && !visible ? '-translate-y-full' : 'translate-y-0'
      }`}
    >
      <div className="w-full flex px-3 sm:px-4 items-center">
        {/* Mobile view - simplified */}
        {isMobile ? (
          <>
            {/* Mobile menu button - only show for authenticated users */}
            {isLoggedIn && (
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="mr-2 sm:mr-4">
                    <Menu className="h-5 w-5 sm:h-6 sm:w-6" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-full sm:w-[540px] p-0">
                  <MobileMenu />
                </SheetContent>
              </Sheet>
            )}

            {/* Logo - centered for mobile */}
            <div className="flex-1 flex justify-center">
              <Logo size="small" className="py-2 sm:hidden" />
              <Logo size="medium" className="py-2 hidden sm:block" />
            </div>

            {/* Mobile Home button and other controls */}
            <div className="flex items-center gap-2">
              {/* Home button */}
              <Link href="/">
                <Button variant="ghost" size="icon" className="mr-1">
                  <Home className="h-5 w-5" />
                </Button>
              </Link>
              
              {isLoggedIn && (
                <Link href="/bass-coins">
                  <BassCoinsDisplay compact={true} />
                </Link>
              )}
              
              {isLoggedIn ? (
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
              ) : (
                <Link href={`/login?ref=${encodeURIComponent(window.location.pathname)}`}>
                  <Button
                    variant="default"
                    size="sm"
                    className="bg-orange-100/40 text-green-700 hover:bg-orange-200/40 hover:text-green-800"
                  >
                    Log In
                  </Button>
                </Link>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Desktop menu button - only show for authenticated users */}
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
              <Logo size="large" className="py-2" />
            </div>

            {/* Header Menu Items - Including Home button */}
            <div className="flex items-center gap-4">
              {/* Static Home button */}
              <Link href="/">
                <Button variant="ghost" className="gap-2">
                  <Home className="h-4 w-4" />
                  Home
                </Button>
              </Link>
              
              {/* Dynamic menu items from database */}
              {headerMenuItems?.map((item) => {
                // Try to find the icon in various icon libraries
                let IconComponent = null;
                
                if (item.icon) {
                  // Try Lucide Icons first (most common)
                  if ((LucideIcons as any)[item.icon]) {
                    IconComponent = (LucideIcons as any)[item.icon];
                  } 
                  // Try Bootstrap Icons (Bs prefix)
                  else if (item.icon.startsWith('Bs') && (BsIcons as any)[item.icon]) {
                    IconComponent = (BsIcons as any)[item.icon];
                  }
                  // Try Font Awesome Icons (Fa prefix)
                  else if (item.icon.startsWith('Fa') && (FaIcons as any)[item.icon]) {
                    IconComponent = (FaIcons as any)[item.icon];
                  }
                  // Try Simple Icons (Si prefix)
                  else if (item.icon.startsWith('Si') && (SiIcons as any)[item.icon]) {
                    IconComponent = (SiIcons as any)[item.icon];
                  }
                  // Try Remix Icons (Ri prefix)
                  else if (item.icon.startsWith('Ri') && (RiIcons as any)[item.icon]) {
                    IconComponent = (RiIcons as any)[item.icon];
                  }
                  // Try Ionicons (Io prefix)
                  else if (item.icon.startsWith('Io') && (IoIcons as any)[item.icon]) {
                    IconComponent = (IoIcons as any)[item.icon];
                  }
                  // Try Ant Design Icons (Ai prefix)
                  else if (item.icon.startsWith('Ai') && (AiIcons as any)[item.icon]) {
                    IconComponent = (AiIcons as any)[item.icon];
                  }
                  // Try Tabler Icons (Tb prefix)
                  else if (item.icon.startsWith('Tb') && (TbIcons as any)[item.icon]) {
                    IconComponent = (TbIcons as any)[item.icon];
                  }
                }
                
                return (
                  <Link key={item.id} href={item.url}>
                    <Button variant="ghost" className="gap-2">
                      {IconComponent ? <IconComponent className="h-4 w-4" /> : null}
                      {item.label}
                    </Button>
                  </Link>
                );
              })}

              {/* Notifications - only visible to logged-in users */}
              {isLoggedIn && (
                <div className="relative">
                  <NotificationsDropdown />
                </div>
              )}

              {/* Search Bar (collapsed into icon on smaller screens) */}
              <div className="hidden sm:flex items-center relative">
                <Button variant="ghost" className="h-9 w-9 p-0" size="icon">
                  <LucideIcons.Search className="h-4 w-4" />
                </Button>
              </div>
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
          </>
        )}
      </div>
    </header>
  );
}