import { Link } from 'wouter';
import { useMenu } from '@/hooks/use-menu';
import { Button } from '@/components/ui/button';
import * as LucideIcons from 'lucide-react';
import type { MenuItem } from '@/hooks/use-menu';

export default function MobileMenu() {
  const { data: menuItems, isLoading, error } = useMenu('main');

  // Add a direct creek management link for admin users
  const adminLinks = [
    { id: 'creek-management', label: 'Creek Management', url: '/admin/creeks', icon: 'Droplets' },
    { id: 'roadmap-management', label: 'Roadmap Management', url: '/admin/roadmap', icon: 'Map' }
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="p-4 border-b">
          <h1 className="text-2xl font-bold text-primary">Loading...</h1>
        </div>
      </div>
    );
  }

  if (error || !menuItems) {
    return (
      <div className="flex flex-col h-full bg-background">
        <div className="p-4 border-b">
          <h1 className="text-2xl font-bold text-primary">Error loading menu</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="p-4 border-b">
        <h1 className="text-2xl font-bold text-primary">Creek & River</h1>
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
        </nav>
      </div>
    </div>
  );
}