import { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Users, Film, UserCheck, Home, Menu, Anchor } from 'lucide-react';
import { cn } from "@/lib/utils";

// Placeholder for database interaction -  Replace with actual database logic
const useMenu = (section) => {
  const menuItems = section === 'admin' ? [
    { label: "User Management", url: "/admin", icon: "Users" },
    { label: "Menu Management", url: "/admin/menu", icon: "Menu" },
    { label: "Cast Management", url: "/admin/casts", icon: "Film" },
    { label: "Creator Management", url: "/admin/creators", icon: "UserCheck" },
    { label: "Creek Management", url: "/admin/creeks", icon: "Anchor" },
  ] : [];
  return { data: menuItems };
};


interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { data: menuItems } = useMenu('admin');
  const pathname = location;


  return (
    <div className="min-h-screen bg-gray-100/40">
      {/* Top navigation */}
      <div className="h-16 bg-white border-b flex items-center px-6">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-2">
            <Home className="h-4 w-4" />
            Back to Site
          </Button>
        </Link>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className="fixed left-0 w-64 bg-white border-r h-[calc(100vh-4rem)] p-4 overflow-y-auto">
          <nav className="space-y-2">
            {menuItems?.map((item) => {
              const LucideIcons = {Users, Menu, Film, UserCheck, Anchor};
              const Icon = (LucideIcons as any)[item.icon]
              return (
                <Link key={item.url} href={item.url}>
                  <Button
                    variant={pathname === item.url ? "secondary" : "ghost"}
                    className="w-full justify-start"
                  >
                    {Icon && <Icon className="mr-2 h-4 w-4" />}
                    {item.label}
                  </Button>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main content */}
        <main className="ml-64 flex-1 min-h-[calc(100vh-4rem)] p-6">
          <div className="max-w-[1200px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}