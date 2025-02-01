import { useLocation } from 'wouter';
import { Home, Users, Video, Settings, User } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { cn } from '@/lib/utils';

const MobileMenu = () => {
  const [location, navigate] = useLocation();
  const { user } = useUser();

  const menuItems = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/creators', label: 'Creators', icon: Users },
    { href: '/add-cast', label: 'Add Cast', icon: Video, protected: true },
    { href: '/profile', label: 'Profile', icon: User, protected: true },
    { href: '/admin', label: 'Admin', icon: Settings, admin: true },
  ];

  return (
    <div className="h-full bg-background">
      <div className="flex flex-col gap-2 p-4">
        {menuItems.map((item) => {
          if ((item.protected && !user) || (item.admin && !user?.isAdmin)) {
            return null;
          }

          const isActive = location === item.href;
          const Icon = item.icon;

          return (
            <button
              key={item.href}
              onClick={() => navigate(item.href)}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default MobileMenu;
