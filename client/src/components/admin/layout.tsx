import { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Users, Film, UserCheck, Home } from 'lucide-react';
import { cn } from "@/lib/utils";

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();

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
        <aside className="w-64 bg-white border-r min-h-[calc(100vh-4rem)] p-4">
          <nav className="space-y-2">
            <Link href="/admin">
              <Button 
                variant={location === "/admin" ? "secondary" : "ghost"}
                className="w-full justify-start"
              >
                <Users className="mr-2 h-4 w-4" />
                User Management
              </Button>
            </Link>
            <Link href="/admin/casts">
              <Button 
                variant={location === "/admin/casts" ? "secondary" : "ghost"}
                className="w-full justify-start"
              >
                <Film className="mr-2 h-4 w-4" />
                Cast Management
              </Button>
            </Link>
            <Link href="/admin/creators">
              <Button 
                variant={location === "/admin/creators" ? "secondary" : "ghost"}
                className="w-full justify-start"
              >
                <UserCheck className="mr-2 h-4 w-4" />
                Creator Management
              </Button>
            </Link>
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-h-[calc(100vh-4rem)] p-6">
          {children}
        </main>
      </div>
    </div>
  );
}