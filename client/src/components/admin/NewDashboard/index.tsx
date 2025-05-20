import React, { useState } from 'react';
import { useLocation, Link } from 'wouter';
import { motion } from 'framer-motion';
import { 
  Home, Settings, Users, ListFilter, Bell, Menu,
  BarChart2, ShoppingBag, FileText, Layout, X, 
  ChevronRight, LogOut, Search, Fish, Droplets,
  Tag, Award, Box, Book, MailCheck, Palette, Map
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle 
} from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';

interface AdminMenuItem {
  name: string;
  path: string;
  icon: React.ReactNode;
  exact?: boolean;
  badge?: string | number;
  group?: string;
}

const ADMIN_MENU_ITEMS: AdminMenuItem[] = [
  {
    name: 'Dashboard',
    path: '/#!/dashboard',
    icon: <Home className="w-5 h-5" />,
    exact: true,
    group: 'main'
  },
  {
    name: 'Users',
    path: '/#!/users',
    icon: <Users className="w-5 h-5" />,
    badge: 5,
    group: 'main'
  },
  {
    name: 'Creators',
    path: '/#!/creators',
    icon: <Award className="w-5 h-5" />,
    group: 'main'
  },
  {
    name: 'Analytics',
    path: '/#!/analytics',
    icon: <BarChart2 className="w-5 h-5" />,
    group: 'main'
  },
  
  // Content group
  {
    name: 'Pages',
    path: '/#!/pages',
    icon: <FileText className="w-5 h-5" />,
    group: 'content'
  },
  {
    name: 'Categories',
    path: '/#!/categories',
    icon: <ListFilter className="w-5 h-5" />,
    group: 'content'
  },
  {
    name: 'Casts',
    path: '/#!/casts',
    icon: <Fish className="w-5 h-5" />,
    group: 'content'
  },
  {
    name: 'Creeks',
    path: '/#!/creeks',
    icon: <Droplets className="w-5 h-5" />,
    group: 'content'
  },
  {
    name: 'Blogs',
    path: '/#!/blogs',
    icon: <Book className="w-5 h-5" />,
    group: 'content'
  },
  
  // Products group
  {
    name: 'Merchandise',
    path: '/#!/merchandise',
    icon: <ShoppingBag className="w-5 h-5" />,
    group: 'products'
  },
  {
    name: 'Lures',
    path: '/#!/lures',
    icon: <Tag className="w-5 h-5" />,
    group: 'products'
  },
  
  // System group
  {
    name: 'Theme',
    path: '/#!/theme',
    icon: <Palette className="w-5 h-5" />,
    group: 'system'
  },
  {
    name: 'Bass Coins',
    path: '/#!/basscoins',
    icon: <Award className="w-5 h-5" />,
    group: 'system'
  },
  {
    name: 'Email',
    path: '/#!/email',
    icon: <MailCheck className="w-5 h-5" />,
    group: 'system'
  },
  {
    name: 'Menus',
    path: '/#!/menus',
    icon: <Map className="w-5 h-5" />,
    group: 'system'
  },
  {
    name: 'Settings',
    path: '/#!/settings',
    icon: <Settings className="w-5 h-5" />,
    group: 'system'
  },
  {
    name: 'Notifications',
    path: '/#!/notifications',
    icon: <Bell className="w-5 h-5" />,
    badge: 3,
    group: 'system'
  },
];

// Group menu items by category
const groupedMenuItems: Record<string, AdminMenuItem[]> = ADMIN_MENU_ITEMS.reduce(
  (acc, item) => {
    const group = item.group || 'other';
    if (!acc[group]) {
      acc[group] = [];
    }
    acc[group].push(item);
    return acc;
  },
  {} as Record<string, AdminMenuItem[]>
);

// Group labels for better organization
const GROUP_LABELS: Record<string, string> = {
  main: 'Main',
  content: 'Content',
  products: 'Products',
  system: 'System',
  other: 'Other'
};

/**
 * New Dashboard Layout
 * A mobile-inspired admin dashboard with smooth animations and modern UI
 */
const NewDashboard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location] = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const { user, isLoading } = useAuth();
  const { toast } = useToast();

  // Check if user is admin
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
      </div>
    );
  }

  if (!user?.isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-4 bg-background">
        <svg 
          xmlns="http://www.w3.org/2000/svg" 
          viewBox="0 0 24 24" 
          fill="none" 
          stroke="currentColor" 
          className="h-16 w-16 text-destructive stroke-2"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <h1 className="text-2xl font-bold">Access Denied</h1>
        <p className="text-muted-foreground text-center max-w-md">
          You do not have permission to access the admin area. Please contact an administrator if you believe this is an error.
        </p>
        <Button asChild>
          <Link href="/">Return to Home</Link>
        </Button>
      </div>
    );
  }

  // Path without the hashbang for matching
  const currentPath = location.replace('#!', '');

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-background border-b z-40 md:hidden">
        <div className="flex items-center justify-between px-4 h-full">
          <div className="flex items-center">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="ml-3 font-bold text-lg">OurCasts Admin</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon">
              <Bell className="h-5 w-5" />
            </Button>
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.avatarUrl || ''} alt={user?.username || 'User'} />
              <AvatarFallback>{user?.username?.slice(0, 2).toUpperCase() || 'U'}</AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetHeader className="p-4 border-b">
            <SheetTitle className="flex items-center">
              <span className="font-bold">OurCasts Admin</span>
              <Button 
                variant="ghost" 
                size="icon" 
                className="ml-auto"
                onClick={() => setIsSidebarOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </SheetTitle>
          </SheetHeader>
          <div className="p-4">
            <div className="flex items-center space-x-4 mb-6">
              <Avatar className="h-10 w-10">
                <AvatarImage src={user?.avatarUrl || ''} alt={user?.username || 'User'} />
                <AvatarFallback>{user?.username?.slice(0, 2).toUpperCase() || 'U'}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{user?.username}</p>
                <p className="text-xs text-muted-foreground">Administrator</p>
              </div>
            </div>
            <div className="relative mb-4">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <ScrollArea className="h-[calc(100vh-200px)]">
              <div className="space-y-6">
                {Object.entries(groupedMenuItems).map(([group, items]) => (
                  <div key={group}>
                    <h3 className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                      {GROUP_LABELS[group]}
                    </h3>
                    <nav className="space-y-1">
                      {items
                        .filter(item => 
                          searchTerm === '' || 
                          item.name.toLowerCase().includes(searchTerm.toLowerCase())
                        )
                        .map(item => {
                          const isActive = item.exact
                            ? currentPath === item.path.replace('#!', '')
                            : currentPath.startsWith(item.path.replace('#!', ''));

                          return (
                            <Link key={item.path} href={item.path}>
                              <a
                                onClick={() => setIsSidebarOpen(false)}
                                className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors ${
                                  isActive
                                    ? "bg-primary text-primary-foreground font-medium"
                                    : "text-foreground hover:bg-accent hover:text-accent-foreground"
                                }`}
                              >
                                {item.icon}
                                <span className="ml-3 flex-1">{item.name}</span>
                                {item.badge && (
                                  <Badge variant={isActive ? "outline" : "secondary"} className="ml-auto">
                                    {item.badge}
                                  </Badge>
                                )}
                                {isActive && <ChevronRight className="ml-auto h-4 w-4" />}
                              </a>
                            </Link>
                          );
                        })}
                    </nav>
                    <Separator className="my-4" />
                  </div>
                ))}
              </div>
            </ScrollArea>
            <div className="pt-4 mt-auto border-t">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/">
                  <Home className="mr-2 h-4 w-4" />
                  Return to Site
                </Link>
              </Button>
              <Button variant="ghost" className="w-full justify-start mt-2 text-destructive hover:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Desktop Sidebar */}
      <div className="hidden md:flex md:flex-col md:w-64 md:border-r">
        <div className="p-4 border-b">
          <h1 className="font-bold text-xl">OurCasts Admin</h1>
        </div>
        <div className="p-4">
          <div className="flex items-center space-x-4 mb-6">
            <Avatar className="h-10 w-10">
              <AvatarImage src={user?.avatarUrl || ''} alt={user?.username || 'User'} />
              <AvatarFallback>{user?.username?.slice(0, 2).toUpperCase() || 'U'}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{user?.username}</p>
              <p className="text-xs text-muted-foreground">Administrator</p>
            </div>
          </div>
          <div className="relative mb-4">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              className="pl-9"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-6">
            {Object.entries(groupedMenuItems).map(([group, items]) => (
              <div key={group}>
                <h3 className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">
                  {GROUP_LABELS[group]}
                </h3>
                <nav className="space-y-1">
                  {items
                    .filter(item => 
                      searchTerm === '' || 
                      item.name.toLowerCase().includes(searchTerm.toLowerCase())
                    )
                    .map(item => {
                      const isActive = item.exact
                        ? currentPath === item.path.replace('#!', '')
                        : currentPath.startsWith(item.path.replace('#!', ''));

                      return (
                        <Link key={item.path} href={item.path}>
                          <a
                            className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors ${
                              isActive
                                ? "bg-primary text-primary-foreground font-medium"
                                : "text-foreground hover:bg-accent hover:text-accent-foreground"
                            }`}
                          >
                            {item.icon}
                            <span className="ml-3 flex-1">{item.name}</span>
                            {item.badge && (
                              <Badge variant={isActive ? "outline" : "secondary"} className="ml-auto">
                                {item.badge}
                              </Badge>
                            )}
                            {isActive && <ChevronRight className="ml-auto h-4 w-4" />}
                          </a>
                        </Link>
                      );
                    })}
                </nav>
                <Separator className="my-4" />
              </div>
            ))}
          </div>
        </ScrollArea>
        <div className="p-4 border-t">
          <Button variant="outline" className="w-full justify-start" asChild>
            <Link href="/">
              <Home className="mr-2 h-4 w-4" />
              Return to Site
            </Link>
          </Button>
          <Button variant="ghost" className="w-full justify-start mt-2 text-destructive hover:text-destructive">
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:overflow-hidden">
        {/* Desktop Header */}
        <header className="hidden md:flex items-center h-16 px-6 border-b">
          <h2 className="text-xl font-semibold">
            {ADMIN_MENU_ITEMS.find(item => 
              item.exact 
                ? currentPath === item.path.replace('#!', '') 
                : currentPath.startsWith(item.path.replace('#!', ''))
            )?.name || 'Dashboard'}
          </h2>
          <div className="ml-auto flex items-center gap-4">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="h-5 w-5" />
              <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0">
                3
              </Badge>
            </Button>
            <Separator orientation="vertical" className="h-8" />
            <div className="flex items-center gap-2">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user?.avatarUrl || ''} alt={user?.username || 'User'} />
                <AvatarFallback>{user?.username?.slice(0, 2).toUpperCase() || 'U'}</AvatarFallback>
              </Avatar>
              <div className="hidden lg:block">
                <p className="text-sm font-medium">{user?.username}</p>
                <p className="text-xs text-muted-foreground">Administrator</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 pt-20 md:pt-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
};

export default NewDashboard;