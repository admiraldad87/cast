import { useLocation } from 'wouter';
import { useUser } from '@/hooks/use-user';
import { useMenu } from '@/hooks/use-menu';
import { cn } from '@/lib/utils';
import * as LucideIcons from 'lucide-react';

const MobileMenu = () => {
  const [location, navigate] = useLocation();
  const { user } = useUser();
  const { data: menuItems } = useMenu('main');

  if (!menuItems) return null;

  return (
    <div className="h-full bg-background">
      <div className="flex flex-col gap-2 p-4">
        {menuItems.map((item) => {
          const isActive = location === item.url;
          const Icon = item.icon ? (LucideIcons as any)[item.icon] : null;

          return (
            <button
              key={item.url}
              onClick={() => navigate(item.url)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              )}
            >
              {Icon && <Icon className="h-5 w-5" />}
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MobileMenu;