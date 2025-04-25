import { Link } from 'wouter';
import { useMenu } from '@/hooks/use-menu';
import { Button } from '@/components/ui/button';
import * as LucideIcons from 'lucide-react';
import type { MenuItem } from '@/hooks/use-menu';
import { useUser } from '@/hooks/use-user';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import Logo from '@/components/logo';

export default function MobileMenu() {
  const { data: menuItems, isLoading, error } = useMenu('main');
  const { logout } = useUser();
  const { toast } = useToast();

  // Add a direct creek management link for admin users
  const adminLinks = [
    { id: 'creek-management', label: 'Creek Management', url: '/admin/creeks', icon: 'Droplets' },
    { id: 'roadmap-management', label: 'Roadmap Management', url: '/admin/roadmap', icon: 'Map' }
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
    <div className="flex flex-col h-full" 
      style={{ 
        backgroundColor: 'rgb(var(--sidebar-background))',
        color: 'rgb(var(--sidebar-foreground))'
      }}
    >
      <div className="p-4 border-b flex items-center" style={{ borderColor: 'rgb(var(--sidebar-border))' }}>
        <Logo size="medium" asLink={false} />
      </div>

      <div className="flex-1 p-4">
        <nav className="space-y-2">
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

          {/* Add Creek Management link for admins */}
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
          
          {/* Logout Section */}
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
        </nav>
      </div>
    </div>
  );
}