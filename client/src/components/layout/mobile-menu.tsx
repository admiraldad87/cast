import { useLocation, Link } from 'wouter';
import { useMenu } from '@/hooks/use-menu';
import * as LucideIcons from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function MobileMenu() {
  const [location] = useLocation();
  const { data: menuItems } = useMenu('main');

  if (!menuItems) return null;

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="p-4 border-b">
        <h1 className="text-2xl font-bold text-primary">Creek & River</h1>
      </div>

      <div className="flex-1 p-4">
        <nav className="space-y-2">
          {menuItems?.map((item) => {
            const isActive = location === item.url;
            const Icon = item.icon ? (LucideIcons as any)[item.icon] : null;

            return (
              <Link key={item.url} href={item.url}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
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