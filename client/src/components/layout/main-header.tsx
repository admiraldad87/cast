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
import { MaintenanceMiniIndicator } from "@/components/ui/maintenance-mini-indicator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTheme } from "@/hooks/use-theme";

export default function MainHeader() {
  const { user, logout } = useUser();
  const { profile } = useProfile();
  const { data: headerMenuItems } = useMenu("header");
  const { theme, setTheme } = useTheme(); // Fixed to use setTheme instead of toggleTheme

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // Check if the user is a guest (user not logged in or has guest role)
  const isGuest = !user || user.id < 0;

  return (
    <header className="sticky top-0 h-14 z-50 w-full bg-white dark:bg-background border-b items-center">
      <div className="w-full flex px-4 items-center">
        {/* Mobile menu button - only show for non-guests */}
        {!isGuest && (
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

        {/* Header Menu Items - only show for non-guests */}
        {!isGuest && (
          <div className="flex items-center gap-4">
            {headerMenuItems?.map((item) => {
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
        )}

        {/* User section */}
        <div className="flex items-center gap-4 ml-auto">
          {user && !isGuest ? (
            <>
              {profile && (
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-orange-100/40 rounded-full">
                  <span className="text-sm font-medium text-green-700">
                    Creator
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2">
                {user && <BassCoinsDisplay />}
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

                    {user.isAdmin && (
                      <>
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
                        
                        {/* Maintenance indicator for admins */}
                        <MaintenanceMiniIndicator />
                      </>
                    )}
                    
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Link href="/achievements">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 hover:bg-green-100"
                          >
                            <LucideIcons.Award className="h-4 w-4 text-green-600" />
                          </Button>
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>My Achievements</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <div className="flex items-center gap-2">
                    
                    <Button variant="ghost" size="icon">
                      <Bell className="h-5 w-5" />
                    </Button>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-medium leading-none">
                      {user.username}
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
                      src={user.avatarUrl || profile?.avatarUrl || undefined}
                    />
                    <AvatarFallback className="bg-orange-100/40 text-green-700">
                      {user.username[0]?.toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Link>
              </div>
            </>
          ) : (
            <div className="ml-auto">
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
