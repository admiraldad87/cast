
import { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Users, Film, UserCheck, Home, LayoutDashboard } from 'lucide-react';
import { cn } from "@/lib/utils";

interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-gray-100/40">
      {/* Top navigation - mobile friendly */}
      <div className="h-16 bg-white border-b flex items-center px-4 md:px-6 justify-between">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-2">
            <Home className="h-4 w-4" />
            <span className="hidden md:inline">Back to Site</span>
          </Button>
        </Link>
      </div>

      <div className="flex flex-col md:flex-row">
        {/* Sidebar - mobile friendly */}
        <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r md:h-[calc(100vh-4rem)] p-4 overflow-x-auto md:overflow-y-auto">
          <nav className="flex md:flex-col gap-2 overflow-x-auto whitespace-nowrap md:whitespace-normal">
            <Link href="/admin">
              <a className="block">
                <Button 
                  variant={location === "/admin" ? "secondary" : "ghost"}
                  className="w-full justify-start"
                >
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  <span className="hidden md:inline">Dashboard</span>
                </Button>
              </a>
            </Link>
            <Link href="/admin/users">
              <a className="block">
                <Button 
                  variant={location === "/admin/users" ? "secondary" : "ghost"}
                  className="w-full justify-start"
                >
                  <Users className="mr-2 h-4 w-4" />
                  <span className="hidden md:inline">Users</span>
                </Button>
              </a>
            </Link>
            <Link href="/admin/casts">
              <a className="block">
                <Button 
                  variant={location === "/admin/casts" ? "secondary" : "ghost"}
                  className="w-full justify-start"
                >
                  <Film className="mr-2 h-4 w-4" />
                  <span className="hidden md:inline">Casts</span>
                </Button>
              </a>
            </Link>
            <Link href="/admin/creators">
              <a className="block">
                <Button 
                  variant={location === "/admin/creators" ? "secondary" : "ghost"}
                  className="w-full justify-start"
                >
                  <UserCheck className="mr-2 h-4 w-4" />
                  <span className="hidden md:inline">Creators</span>
                </Button>
              </a>
            </Link>
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-h-[calc(100vh-8rem)] p-4 md:p-6">
          <div className="max-w-[1200px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
