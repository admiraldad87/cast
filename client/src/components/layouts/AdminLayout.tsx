import React, { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertCircle,
  BarChart3,
  FileText,
  Home,
  Settings,
  Users,
  ListFilter,
  Layout,
  Bell,
  Menu,
  X,
  ChevronRight,
  ShoppingBag,
  Image,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';

interface AdminLayoutProps {
  children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
  const [location] = useLocation();
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = React.useState(false);

  // Function to toggle sidebar on mobile
  const toggleMobileSidebar = () => {
    setIsMobileSidebarOpen(!isMobileSidebarOpen);
  };

  // Check if user is admin
  React.useEffect(() => {
    if (!isLoading && !user?.isAdmin) {
      toast({
        title: 'Access Denied',
        description: 'You do not have permission to access the admin area.',
        variant: 'destructive',
      });
    }
  }, [user, isLoading, toast]);

  const navigationItems = [
    {
      name: 'Dashboard',
      href: '/admin',
      icon: <Home className="w-5 h-5" />,
      exact: true,
    },
    {
      name: 'Pages',
      href: '/admin/pages',
      icon: <FileText className="w-5 h-5" />,
      exact: false,
    },
    {
      name: 'Media Manager',
      href: '/admin/media',
      icon: <Image className="w-5 h-5" />,
      exact: false,
    },
    {
      name: 'SEO Settings',
      href: '/admin/seo',
      icon: <BarChart3 className="w-5 h-5" />,
      exact: false,
    },
    {
      name: 'Users',
      href: '/admin/users',
      icon: <Users className="w-5 h-5" />,
      exact: false,
    },
    {
      name: 'Content Categories',
      href: '/admin/categories',
      icon: <ListFilter className="w-5 h-5" />,
      exact: false,
    },
    {
      name: 'Site Settings',
      href: '/admin/settings',
      icon: <Settings className="w-5 h-5" />,
      exact: false,
    },
    {
      name: 'Theme Settings',
      href: '/admin/theme',
      icon: <Layout className="w-5 h-5" />,
      exact: false,
    },
    {
      name: 'Notifications',
      href: '/admin/notifications',
      icon: <Bell className="w-5 h-5" />,
      exact: false,
    },
    {
      name: 'Merchandise Sources',
      href: '/admin/merchandise-sources',
      icon: <ShoppingBag className="w-5 h-5" />,
      exact: false,
    },
  ];

  // If still loading or not admin, show loading or access denied
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
      </div>
    );
  }

  if (!user?.isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-4">
        <AlertCircle className="h-16 w-16 text-destructive" />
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

  return (
    <div className="flex h-screen bg-background">
      {/* Mobile sidebar toggle */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="icon"
          onClick={toggleMobileSidebar}
          className="rounded-full"
        >
          {isMobileSidebarOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </Button>
      </div>

      {/* Mobile Sidebar */}
      <div
        className={`fixed inset-0 z-40 transform lg:hidden ${
          isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-300 ease-in-out`}
      >
        <div className="relative flex flex-col w-72 h-full bg-card text-card-foreground border-r overflow-y-auto pt-16 pb-4">
          <div className="px-4 py-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">OurCasts Admin</h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleMobileSidebar}
              className="lg:hidden"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
          <Separator />
          <nav className="flex-1 px-2 mt-4 space-y-1">
            {navigationItems.map((item) => {
              const isActive = item.exact
                ? location === item.href
                : location.startsWith(item.href);
              
              return (
                <Link key={item.name} href={item.href}>
                  <a
                    onClick={() => setIsMobileSidebarOpen(false)}
                    className={`flex items-center px-4 py-3 text-sm rounded-md ${
                      isActive
                        ? "bg-primary text-primary-foreground font-medium"
                        : "text-foreground hover:bg-muted"
                    }`}
                  >
                    {item.icon}
                    <span className="ml-3">{item.name}</span>
                    {isActive && <ChevronRight className="ml-auto h-4 w-4" />}
                  </a>
                </Link>
              );
            })}
          </nav>
          <Separator className="my-4" />
          <div className="px-4">
            <Button asChild variant="outline" className="w-full">
              <Link href="/">Return to Site</Link>
            </Button>
          </div>
        </div>
        <div 
          className="absolute inset-0 bg-black/50" 
          onClick={toggleMobileSidebar}
        ></div>
      </div>

      {/* Desktop Sidebar */}
      <div
        className={`hidden lg:flex h-full ${
          isSidebarOpen ? "w-72" : "w-20"
        } flex-col bg-card text-card-foreground border-r transition-all duration-300`}
      >
        <div className="p-4 flex items-center justify-between">
          {isSidebarOpen ? (
            <h2 className="text-xl font-bold">OurCasts Admin</h2>
          ) : (
            <div className="flex justify-center w-full">
              <span className="font-bold">OC</span>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="ml-auto"
          >
            {isSidebarOpen ? (
              <ChevronRight className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
        <Separator />
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
          {navigationItems.map((item) => {
            const isActive = item.exact
              ? location === item.href
              : location.startsWith(item.href);
            
            return isSidebarOpen ? (
              <Link key={item.name} href={item.href}>
                <a
                  className={`flex items-center px-4 py-3 text-sm rounded-md ${
                    isActive
                      ? "bg-primary text-primary-foreground font-medium"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  {item.icon}
                  <span className="ml-3">{item.name}</span>
                  {isActive && (
                    <ChevronRight className="ml-auto h-4 w-4" />
                  )}
                </a>
              </Link>
            ) : (
              <TooltipProvider key={item.name}>
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <Link href={item.href}>
                      <a
                        className={`flex items-center justify-center p-3 rounded-md ${
                          isActive
                            ? "bg-primary text-primary-foreground"
                            : "text-foreground hover:bg-muted"
                        }`}
                      >
                        {item.icon}
                      </a>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="right">{item.name}</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </nav>
        <Separator />
        <div className="p-4">
          {isSidebarOpen ? (
            <Button asChild variant="outline" className="w-full">
              <Link href="/">Return to Site</Link>
            </Button>
          ) : (
            <TooltipProvider>
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <Button asChild variant="outline" size="icon">
                    <Link href="/">
                      <Home className="h-5 w-5" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Return to Site</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-background">
          {/* Page content */}
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;