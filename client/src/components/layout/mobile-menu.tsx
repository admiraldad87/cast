import { Link } from 'wouter';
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

export default function MobileMenu() {
  const { data: menuItems, isLoading, error } = useMenu('main');
  const { user, logout, isLoggedIn } = useUser();
  const { profile } = useProfile();
  const { toast } = useToast();

  // Add a direct creek management link for admin users
  const adminLinks = [
    { id: 'creek-management', label: 'Creek Management', url: '/admin/creeks', icon: 'Droplets' },
    { id: 'roadmap-management', label: 'Roadmap Management', url: '/admin/roadmap', icon: 'Map' }
  ];

  // User profile links
  const userLinks = [
    { id: 'profile', label: 'My Profile', url: '/profile', icon: 'User' },
    { id: 'bass-coins', label: 'Bass Coins', url: '/bass-coins', icon: 'CreditCard' },
    { id: 'settings', label: 'Settings', url: '/profile/settings', icon: 'Settings' }
  ];

  const handleLogout = async () => {
    try {
      await logout();
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
    } catch (error) {
      console.error("Logout failed:", error);
      toast({
        title: "Logout failed",
        description: "There was a problem logging out. Please try again.",
        variant: "destructive"
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full" 
        style={{ 
          backgroundColor: 'rgb(var(--sidebar-background))',
          color: 'rgb(var(--sidebar-foreground))'
        }}
      >
        <div className="p-4 border-b" style={{ borderColor: 'rgb(var(--sidebar-border))' }}>
          <h1 className="text-2xl font-bold" style={{ color: 'rgb(var(--sidebar-primary))' }}>Loading...</h1>
        </div>
      </div>
    );
  }

  if (error || !menuItems) {
    return (
      <div className="flex flex-col h-full" 
        style={{ 
          backgroundColor: 'rgb(var(--sidebar-background))',
          color: 'rgb(var(--sidebar-foreground))'
        }}
      >
        <div className="p-4 border-b" style={{ borderColor: 'rgb(var(--sidebar-border))' }}>
          <h1 className="text-2xl font-bold" style={{ color: 'rgb(var(--sidebar-primary))' }}>Error loading menu</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-sidebar text-sidebar-foreground">
      {/* Header with Logo and User Profile */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center justify-between mb-4">
          <Logo size="medium" asLink={false} />
          {isLoggedIn && (
            <Link href="/bass-coins">
              <BassCoinsDisplay compact={true} />
            </Link>
          )}
        </div>
        
        {/* User Profile Section */}
        {isLoggedIn && user && (
          <div className="flex items-center space-x-3 py-2 px-1">
            <Avatar className="h-12 w-12 shadow-md border-2 border-orange-100/40">
              <AvatarImage
                src={(user && user.avatarUrl) || profile?.avatarUrl || undefined}
                alt={user.username || 'User'}
              />
              <AvatarFallback className="bg-orange-100/40 text-green-700">
                {user.username ? user.username[0]?.toUpperCase() : 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <span className="font-semibold">{user.username || 'User'}</span>
              <span className="text-xs text-muted-foreground">{user.email || ''}</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 p-4 overflow-y-auto">
        {/* User Profile Quick Links */}
        {isLoggedIn && (
          <div className="mb-4">
            <h3 className="text-sm font-semibold mb-2 text-muted-foreground">MY ACCOUNT</h3>
            <nav className="space-y-1">
              {userLinks.map((item) => {
                const Icon = (LucideIcons as any)[item.icon];
                return (
                  <Link key={item.id} href={item.url}>
                    <Button
                      variant="ghost"
                      className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
                    >
                      {Icon && <Icon className="mr-2 h-4 w-4" />}
                      {item.label}
                    </Button>
                  </Link>
                );
              })}
            </nav>
            <Separator className="my-4" />
          </div>
        )}
        
        {/* Main Menu */}
        <h3 className="text-sm font-semibold mb-2 text-muted-foreground">MAIN MENU</h3>
        <nav className="space-y-1">
          {menuItems.map((item: MenuItem) => {
            const Icon = item.icon && (LucideIcons as Record<string, any>)[item.icon] ? 
              (LucideIcons as Record<string, any>)[item.icon] : 
              null;

            return (
              <Link key={item.id} href={item.url}>
                <Button
                  variant="ghost"
                  className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
                >
                  {Icon && <Icon className="mr-2 h-4 w-4" />}
                  {item.label}
                </Button>
              </Link>
            );
          })}
        </nav>

        {/* Admin Links */}
        {user && user.isAdmin && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold mb-2 text-muted-foreground">ADMIN</h3>
            <nav className="space-y-1">
              {adminLinks.map((item) => {
                const Icon = (LucideIcons as any)[item.icon];
                return (
                  <Link key={item.id} href={item.url}>
                    <Button
                      variant="ghost"
                      className="w-full justify-start hover:bg-orange-50/40 rounded-xl"
                    >
                      {Icon && <Icon className="mr-2 h-4 w-4" />}
                      {item.label}
                    </Button>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
          
        {/* Logout Section */}
        {isLoggedIn && (
          <div className="mt-8">
            <Separator className="my-4" />
            <Button
              variant="destructive"
              className="w-full justify-start" 
              onClick={handleLogout}
            >
              <LucideIcons.LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}