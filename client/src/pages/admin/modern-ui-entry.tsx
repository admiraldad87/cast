import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/admin/layout';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useLocation, useRoute, Link, Switch, Route } from 'wouter';
import { 
  Check, 
  Smartphone, 
  Laptop, 
  LayoutGrid, 
  Undo2, 
  Home, 
  Users, 
  Package, 
  Settings, 
  BarChart, 
  Menu, 
  X,
  ChevronRight,
  Folder as FolderTree,
  BookText as ListTree,
  Medal as Award, 
  Trophy,
  ShoppingBag,
  Store,
  ShieldCheck as Shield,
  Palette,
  FileText,
  GraduationCap,
  CircleDollarSign as Coins,
  Fish,
  ArrowUpRight,
  LineChart,
  UsersRound,
  MessageSquare,
  Map,
  Activity,
  TrendingUp
} from 'lucide-react';
import AdminPageLoader from '@/components/admin/AdminPageLoader';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

/**
 * Modern Admin Dashboard
 * A completely redesigned mobile-first admin interface
 */
const ModernUiEntry: React.FC = () => {
  const { user } = useAuth();
  const [location] = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [matched, params] = useRoute('/dashboard/:section?');
  // Make sure we always have a valid section even with the root /dashboard/ path
  const activePage = matched && params?.section ? params.section : 'overview';

  // Determine if we're on the landing page or one of the dashboard pages
  const isLandingPage = location === '/admin/modern-dashboard';
  
  // Close sidebar when clicking outside on mobile
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const sidebar = document.getElementById('mobile-sidebar');
      if (sidebar && !sidebar.contains(e.target as Node) && isSidebarOpen) {
        setIsSidebarOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isSidebarOpen]);

  // If we're on the landing page, show the introduction cards
  if (isLandingPage) {
    return (
      <AdminLayout>
        <Helmet>
          <title>Modern Admin Dashboard | OurCasts</title>
        </Helmet>
        
        <div className="container mx-auto py-8">
          <div className="flex flex-col gap-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Modern Admin Dashboard</h1>
              <p className="text-muted-foreground">
                Experience our new mobile-inspired admin interface with improved UI and performance
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Smartphone className="h-5 w-5 text-primary" />
                    Modern Mobile UI
                  </CardTitle>
                  <CardDescription>
                    Our redesigned admin dashboard optimized for all devices
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 mt-0.5" />
                      <p>Mobile-first design with responsive layouts</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 mt-0.5" />
                      <p>Improved loading performance with intelligent caching</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 mt-0.5" />
                      <p>Streamlined workflow with contextual actions</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 mt-0.5" />
                      <p>Consistent error handling and graceful fallbacks</p>
                    </div>
                  </div>
                  
                  <div className="flex justify-center">
                    <img 
                      src="/admin-dashboard-preview.png" 
                      alt="Modern Admin Dashboard Preview" 
                      className="rounded-md border shadow-sm max-w-full h-auto"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YxZjVmOSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMThweCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgZmlsbD0iIzY0NzQ4YiI+TW9kZXJuIEFkbWluIERhc2hib2FyZDwvdGV4dD48L3N2Zz4=';
                      }}
                    />
                  </div>
                </CardContent>
                <CardFooter>
                  <div className="w-full space-y-3">
                    <Button className="w-full gap-2" size="lg" asChild>
                      <a href="/admin/new/dashboard">
                        <LayoutGrid className="h-5 w-5" />
                        <span>Launch Modern Dashboard</span>
                      </a>
                    </Button>
                    <p className="text-xs text-center text-muted-foreground">
                      The new dashboard will open in this browser window
                    </p>
                  </div>
                </CardFooter>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Laptop className="h-5 w-5 text-blue-500" />
                    Classic Admin Interface
                  </CardTitle>
                  <CardDescription>
                    Continue using the existing admin interface
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 mt-0.5" />
                      <p>Familiar layout and navigation</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 mt-0.5" />
                      <p>Access to all existing admin functionality</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 mt-0.5" />
                      <p>Traditional desktop-oriented experience</p>
                    </div>
                    <div className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-500 mt-0.5" />
                      <p>Standard UI components and interactions</p>
                    </div>
                  </div>
                  
                  <div className="py-8 flex items-center justify-center border rounded-md bg-muted/40">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Laptop className="h-16 w-16" />
                      <p>Classic Admin Interface</p>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <div className="w-full space-y-3">
                    <Button variant="outline" className="w-full gap-2" size="lg" asChild>
                      <a href="/admin">
                        <Undo2 className="h-5 w-5" />
                        <span>Return to Classic Dashboard</span>
                      </a>
                    </Button>
                    <p className="text-xs text-center text-muted-foreground">
                      Continue using the original admin interface
                    </p>
                  </div>
                </CardFooter>
              </Card>
            </div>
            
            <div className="bg-muted p-6 rounded-lg">
              <h2 className="text-xl font-semibold mb-3">About the New Dashboard</h2>
              <p className="mb-4">
                Our new mobile-inspired admin dashboard provides a modern, responsive user interface that works seamlessly across all devices while fixing loading and performance issues in the original interface.
              </p>
              <p>
                During this transition period, both admin interfaces will remain available. Feel free to try the new experience and provide feedback as we continue to improve it.
              </p>
            </div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Create navigation items for the dashboard, grouped by category
  const contentNavItems = [
    { 
      name: 'Dashboard', 
      icon: <BarChart className="h-5 w-5" />, 
      path: '/dashboard/overview',
      active: activePage === 'overview',
      disabled: false 
    },
    { 
      name: 'Casts', 
      icon: <LayoutGrid className="h-5 w-5" />, 
      path: '/dashboard/casts',
      active: activePage === 'casts',
      disabled: false 
    },
    { 
      name: 'Creators', 
      icon: <Users className="h-5 w-5" />, 
      path: '/dashboard/creators',
      active: activePage === 'creators',
      disabled: false 
    },
    { 
      name: 'Creeks', 
      icon: <Home className="h-5 w-5" />, 
      path: '/dashboard/creeks',
      active: activePage === 'creeks',
      disabled: false 
    },
    { 
      name: 'Categories', 
      icon: <FolderTree className="h-5 w-5" />, 
      path: '/dashboard/categories',
      active: activePage === 'categories',
      disabled: false 
    },
    { 
      name: 'Blog Categories', 
      icon: <ListTree className="h-5 w-5" />, 
      path: '/dashboard/blog-categories',
      active: activePage === 'blog-categories',
      disabled: false 
    }
  ];
  
  const userNavItems = [
    { 
      name: 'User Management', 
      icon: <Users className="h-5 w-5" />, 
      path: '/dashboard/users',
      active: activePage === 'users',
      disabled: false 
    },
    { 
      name: 'Bass Coins', 
      icon: <Coins className="h-5 w-5" />, 
      path: '/dashboard/bass-coins',
      active: activePage === 'bass-coins',
      disabled: false 
    },
    { 
      name: 'Awards', 
      icon: <Award className="h-5 w-5" />, 
      path: '/dashboard/awards',
      active: activePage === 'awards',
      disabled: false 
    },
    { 
      name: 'Achievements', 
      icon: <Trophy className="h-5 w-5" />, 
      path: '/dashboard/achievements',
      active: activePage === 'achievements',
      disabled: false 
    }
  ];
  
  const storeNavItems = [
    { 
      name: 'Merchandise', 
      icon: <ShoppingBag className="h-5 w-5" />, 
      path: '/dashboard/merchandise',
      active: activePage === 'merchandise',
      disabled: false 
    },
    { 
      name: 'Lures', 
      icon: <Fish className="h-5 w-5" />, 
      path: '/dashboard/lures',
      active: activePage === 'lures',
      disabled: false 
    },
    { 
      name: 'Tackle Sources', 
      icon: <Store className="h-5 w-5" />, 
      path: '/dashboard/tackle-sources',
      active: activePage === 'tackle-sources',
      disabled: false 
    }
  ];
  
  const siteNavItems = [
    { 
      name: 'Menu Management', 
      icon: <Menu className="h-5 w-5" />, 
      path: '/dashboard/menu',
      active: activePage === 'menu',
      disabled: false 
    },
    { 
      name: 'Permissions', 
      icon: <Shield className="h-5 w-5" />, 
      path: '/dashboard/permissions',
      active: activePage === 'permissions',
      disabled: false 
    },
    { 
      name: 'Theme Management', 
      icon: <Palette className="h-5 w-5" />, 
      path: '/dashboard/theme',
      active: activePage === 'theme',
      disabled: false 
    },
    { 
      name: 'Pages', 
      icon: <FileText className="h-5 w-5" />, 
      path: '/dashboard/pages',
      active: activePage === 'pages',
      disabled: false 
    },
    { 
      name: 'Tutorials', 
      icon: <GraduationCap className="h-5 w-5" />, 
      path: '/dashboard/tutorials',
      active: activePage === 'tutorials',
      disabled: false 
    },
    { 
      name: 'Settings', 
      icon: <Settings className="h-5 w-5" />, 
      path: '/dashboard/settings',
      active: activePage === 'settings',
      disabled: false 
    }
  ];
  
  // Combine all nav items for easier iteration in the sidebar
  const allNavItems = [
    { group: 'Content', items: contentNavItems },
    { group: 'Users', items: userNavItems },
    { group: 'Store', items: storeNavItems },
    { group: 'Site', items: siteNavItems }
  ];

  // Mobile sidebar for navigation
  const MobileSidebar = () => (
    <div 
      id="mobile-sidebar"
      className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 bg-background border-r transform transition-transform duration-200 ease-in-out overflow-y-auto",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}
    >
      <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-background z-10">
        <h2 className="font-semibold">OurCasts Dashboard</h2>
        <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)}>
          <X className="h-5 w-5" />
        </Button>
      </div>
      
      <div className="py-4">
        <div className="px-3 mb-4">
          <div className="bg-muted rounded-lg p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-medium">{user?.username?.[0].toUpperCase() || 'A'}</span>
            </div>
            <div>
              <p className="font-medium">{user?.username || 'Admin User'}</p>
              <Badge variant="secondary">Administrator</Badge>
            </div>
          </div>
        </div>
        
        <div className="space-y-6 px-3">
          {allNavItems.map((section, idx) => (
            <div key={idx} className="space-y-2">
              <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold px-3 mb-1">
                {section.group}
              </h3>
              {section.items.map((item) => (
                <Link
                  key={item.name}
                  href={item.disabled ? '#' : item.path}
                  onClick={(e) => {
                    if (item.disabled) e.preventDefault();
                    setIsSidebarOpen(false);
                  }}
                  className={cn(
                    "flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors",
                    item.active 
                      ? "bg-primary text-primary-foreground" 
                      : "text-foreground hover:bg-muted",
                    item.disabled && "opacity-50 cursor-not-allowed"
                  )}
                >
                  {item.icon}
                  <span className="ml-3">{item.name}</span>
                  {item.active && <ChevronRight className="ml-auto h-4 w-4" />}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  /**
 * Dashboard Overview Page Component
 * Shows key metrics and quick links to important admin areas
 */
const DashboardPage = () => {
  // For a real implementation, we would fetch this data from the API
  // This is sample data for demonstration purposes
  const stats = [
    { 
      title: 'Total Users', 
      value: '2,845', 
      change: '+15%', 
      icon: <UsersRound className="h-5 w-5 text-blue-500" />,
      color: 'bg-blue-50' 
    },
    { 
      title: 'Total Casts', 
      value: '167', 
      change: '+7%', 
      icon: <FileText className="h-5 w-5 text-indigo-500" />,
      color: 'bg-indigo-50' 
    },
    { 
      title: 'Registered Creeks', 
      value: '385', 
      change: '+12%', 
      icon: <Map className="h-5 w-5 text-green-500" />,
      color: 'bg-green-50' 
    },
    { 
      title: 'New Comments', 
      value: '28', 
      change: '+23%', 
      icon: <MessageSquare className="h-5 w-5 text-amber-500" />,
      color: 'bg-amber-50' 
    }
  ];

  const activities = [
    { user: 'Sarah J.', action: 'posted a new cast', time: '2 mins ago' },
    { user: 'Mike T.', action: 'followed Creek #42', time: '15 mins ago' },
    { user: 'Lisa R.', action: 'earned Bass Master badge', time: '1 hour ago' },
    { user: 'John D.', action: 'commented on Creek Report', time: '3 hours ago' },
    { user: 'Admin', action: 'updated site settings', time: '5 hours ago' },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Dashboard Overview</h1>
        <Button size="sm" variant="outline">
          <TrendingUp className="mr-2 h-4 w-4" />
          View Analytics
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">{stat.title}</p>
                  <h3 className="text-2xl font-bold">{stat.value}</h3>
                </div>
                <div className={`p-2 rounded-lg ${stat.color}`}>
                  {stat.icon}
                </div>
              </div>
              <div className="mt-2 flex items-center text-sm">
                <span className="text-green-600 font-medium flex items-center">
                  {stat.change}
                  <ArrowUpRight className="ml-1 h-3 w-3" />
                </span>
                <span className="text-muted-foreground ml-2">from last month</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest actions across the platform</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {activities.map((activity, i) => (
                <div key={i} className="flex items-start space-x-4 pb-4 border-b last:border-0 last:pb-0">
                  <div className="bg-primary/10 rounded-full p-2">
                    <Activity className="h-4 w-4 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">
                      <span className="font-semibold">{activity.user}</span> {activity.action}
                    </p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="ghost" size="sm" className="ml-auto">
              View All Activity
            </Button>
          </CardFooter>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common administrative tasks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button asChild className="w-full justify-start" variant="outline">
              <Link to="/dashboard/users">
                <UsersRound className="mr-2 h-4 w-4" />
                Manage Users
              </Link>
            </Button>
            <Button asChild className="w-full justify-start" variant="outline">
              <Link to="/dashboard/casts">
                <FileText className="mr-2 h-4 w-4" />
                Approve Cast Submissions
              </Link>
            </Button>
            <Button asChild className="w-full justify-start" variant="outline">
              <Link to="/dashboard/creeks">
                <Map className="mr-2 h-4 w-4" />
                Add New Creek
              </Link>
            </Button>
            <Button asChild className="w-full justify-start" variant="outline">
              <Link to="/dashboard/lures">
                <Fish className="mr-2 h-4 w-4" />
                Update Lure Prices
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

// Render the dashboard component based on the active page
  const renderDashboardContent = () => {
    // Content management pages
    if (activePage === 'overview') {
      return <DashboardPage />;
    } else if (activePage === 'casts') {
      return (
        <AdminPageLoader
          pageTitle="Casts Management"
          endpoint="/api/admin/casts"
          emptyMessage="No casts found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'title', header: 'Title' },
            { key: 'username', header: 'Creator' },
            { key: 'featured', header: 'Featured', type: 'boolean' },
            { key: 'created_at', header: 'Created', type: 'date' },
            { key: 'likes', header: 'Likes' }
          ]}
          actions={['view', 'edit', 'delete', 'feature']}
        />
      );
    } else if (activePage === 'creators') {
      return (
        <AdminPageLoader
          pageTitle="Creators Management"
          endpoint="/api/admin/creators"
          emptyMessage="No creators found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'username', header: 'Username' },
            { key: 'verified', header: 'Verified', type: 'boolean' },
            { key: 'created_at', header: 'Created', type: 'date' },
            { key: 'followers', header: 'Followers' }
          ]}
          actions={['view', 'edit', 'verify']}
        />
      );
    } else if (activePage === 'creeks') {
      return (
        <AdminPageLoader
          pageTitle="Creeks Management"
          endpoint="/api/admin/creeks"
          emptyMessage="No creeks found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'name', header: 'Creek Name' },
            { key: 'county', header: 'County' },
            { key: 'usgs_id', header: 'USGS ID' },
            { key: 'favorites', header: 'Favorites' }
          ]}
          actions={['view', 'edit', 'delete']}
        />
      );
    } else if (activePage === 'categories') {
      return (
        <AdminPageLoader
          pageTitle="Categories Management"
          endpoint="/api/admin/categories"
          emptyMessage="No categories found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'name', header: 'Name' },
            { key: 'slug', header: 'Slug' },
            { key: 'count', header: 'Casts' }
          ]}
          actions={['edit', 'delete']}
        />
      );
    } else if (activePage === 'blog-categories') {
      return (
        <AdminPageLoader
          pageTitle="Blog Categories"
          endpoint="/api/admin/blog-categories"
          emptyMessage="No blog categories found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'name', header: 'Name' },
            { key: 'slug', header: 'Slug' },
            { key: 'count', header: 'Blogs' }
          ]}
          actions={['edit', 'delete']}
        />
      );
    } 
    
    // User management pages
    else if (activePage === 'users') {
      return <UsersManagementPage />;
    } else if (activePage === 'bass-coins') {
      return (
        <AdminPageLoader
          pageTitle="Bass Coins Management"
          endpoint="/api/admin/bass-coins"
          emptyMessage="No bass coins transactions found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'username', header: 'User' },
            { key: 'amount', header: 'Amount' },
            { key: 'reason', header: 'Reason' },
            { key: 'created_at', header: 'Date', type: 'date' },
          ]}
          actions={['view']}
        />
      );
    } else if (activePage === 'awards') {
      return (
        <AdminPageLoader
          pageTitle="Awards Management"
          endpoint="/api/admin/awards"
          emptyMessage="No awards found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'name', header: 'Award Name' },
            { key: 'icon', header: 'Icon', type: 'image' },
            { key: 'coins_cost', header: 'Coins Cost' },
            { key: 'category', header: 'Category' }
          ]}
          actions={['edit', 'delete']}
        />
      );
    } else if (activePage === 'achievements') {
      return (
        <AdminPageLoader
          pageTitle="Achievements Management"
          endpoint="/api/admin/achievements"
          emptyMessage="No achievements found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'name', header: 'Name' },
            { key: 'description', header: 'Description' },
            { key: 'coins_reward', header: 'Coins Reward' },
          ]}
          actions={['edit', 'delete']}
        />
      );
    }
    
    // Store management pages
    else if (activePage === 'merchandise') {
      return <MerchandisePage />;
    } else if (activePage === 'lures') {
      return (
        <AdminPageLoader
          pageTitle="Lures Management"
          endpoint="/api/admin/lures"
          emptyMessage="No lures found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'name', header: 'Name' },
            { key: 'brand', header: 'Brand' },
            { key: 'category', header: 'Category' },
            { key: 'current_price', header: 'Current Price' }
          ]}
          actions={['view', 'edit', 'delete']}
        />
      );
    } else if (activePage === 'tackle-sources') {
      return (
        <AdminPageLoader
          pageTitle="Tackle Sources"
          endpoint="/api/admin/tackle-sources"
          emptyMessage="No tackle sources found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'name', header: 'Source Name' },
            { key: 'website', header: 'Website' },
            { key: 'active', header: 'Active', type: 'boolean' }
          ]}
          actions={['edit', 'delete']}
        />
      );
    }
    
    // Site management pages
    else if (activePage === 'menu') {
      return (
        <AdminPageLoader
          pageTitle="Menu Management"
          endpoint="/api/admin/menu-items"
          emptyMessage="No menu items found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'label', header: 'Label' },
            { key: 'url', header: 'URL' },
            { key: 'order', header: 'Order' },
            { key: 'parent_id', header: 'Parent' },
            { key: 'permission_level', header: 'Permission' }
          ]}
          actions={['edit', 'delete', 'reorder']}
        />
      );
    } else if (activePage === 'permissions') {
      return (
        <AdminPageLoader
          pageTitle="Permissions Management"
          endpoint="/api/admin/permissions"
          emptyMessage="No permissions found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'name', header: 'Name' },
            { key: 'description', header: 'Description' },
            { key: 'level', header: 'Level' }
          ]}
          actions={['edit']}
        />
      );
    } else if (activePage === 'theme') {
      return (
        <AdminPageLoader
          pageTitle="Theme Management"
          endpoint="/api/admin/themes"
          emptyMessage="No themes found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'name', header: 'Name' },
            { key: 'active', header: 'Active', type: 'boolean' },
            { key: 'color_scheme', header: 'Color Scheme' }
          ]}
          actions={['edit', 'activate']}
        />
      );
    } else if (activePage === 'pages') {
      return (
        <AdminPageLoader
          pageTitle="Pages Management"
          endpoint="/api/admin/pages"
          emptyMessage="No pages found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'title', header: 'Title' },
            { key: 'slug', header: 'Slug' },
            { key: 'created_at', header: 'Created', type: 'date' },
            { key: 'updated_at', header: 'Last Updated', type: 'date' }
          ]}
          actions={['view', 'edit', 'delete']}
        />
      );
    } else if (activePage === 'tutorials') {
      return (
        <AdminPageLoader
          pageTitle="Tutorials Management"
          endpoint="/api/admin/tutorials"
          emptyMessage="No tutorials found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'title', header: 'Title' },
            { key: 'type', header: 'Type' },
            { key: 'active', header: 'Active', type: 'boolean' },
            { key: 'created_at', header: 'Created', type: 'date' }
          ]}
          actions={['edit', 'delete']}
        />
      );
    } else if (activePage === 'settings') {
      return (
        <AdminPageLoader
          pageTitle="Site Settings"
          endpoint="/api/admin/site-settings"
          emptyMessage="No settings found"
          columns={[
            { key: 'id', header: 'ID' },
            { key: 'key', header: 'Setting Key' },
            { key: 'value', header: 'Value' },
            { key: 'group', header: 'Group' }
          ]}
          actions={['edit']}
        />
      );
    }
    
    // Default fallback
    return <DashboardPage />;
  };

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{`${activePage.charAt(0).toUpperCase() + activePage.slice(1)} | Modern Admin`}</title>
      </Helmet>
      
      {/* Mobile Header */}
      <header className="sticky top-0 z-10 bg-background border-b">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
            <h1 className="font-semibold hidden md:block">OurCasts Admin</h1>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium hidden sm:block">
              {user?.username || 'Admin'}
            </span>
            <Button variant="ghost" size="sm" asChild>
              <a href="/admin">Classic View</a>
            </Button>
          </div>
        </div>
      </header>
      
      {/* Mobile Sidebar */}
      <MobileSidebar />
      
      {/* Main Content */}
      <div className="flex">
        {/* Desktop Sidebar */}
        <aside className="hidden md:block w-72 border-r min-h-[calc(100vh-3.5rem)] sticky top-14 overflow-y-auto">
          <div className="p-4">
            <div className="space-y-6">
              {allNavItems.map((section, idx) => (
                <div key={idx} className="space-y-2">
                  <h3 className="text-xs uppercase tracking-wider text-muted-foreground font-semibold px-3 mb-1">
                    {section.group}
                  </h3>
                  {section.items.map((item) => (
                    <Link
                      key={item.name}
                      to={item.disabled ? '#' : item.path}
                      onClick={(e) => item.disabled && e.preventDefault()}
                      className={cn(
                        "flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors",
                        item.active 
                          ? "bg-primary text-primary-foreground" 
                          : "text-foreground hover:bg-muted",
                        item.disabled && "opacity-50 cursor-not-allowed"
                      )}
                    >
                      {item.icon}
                      <span className="ml-3">{item.name}</span>
                      {item.active && <ChevronRight className="ml-auto h-4 w-4" />}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </aside>
        
        {/* Content Area */}
        <main className="flex-1 p-4 md:p-6">
          <AdminPageLoader
            isLoading={false}
            isError={false}
            error={null}
          >
            {renderDashboardContent()}
          </AdminPageLoader>
        </main>
      </div>
    </div>
  );
};

/**
 * Dashboard Overview Component
 */
const DashboardPage: React.FC = () => {
  const { data: stats = {} } = useQuery<{ 
    totalUsers?: number;
    totalCreators?: number;
    totalCasts?: number;
    totalCreeks?: number;
  }>({
    queryKey: ["/api/admin/statistics"],
    refetchOnWindowFocus: false,
  });
  
  const statCards = [
    { title: 'Total Users', value: stats?.totalUsers ?? 0, icon: <Users className="h-5 w-5" /> },
    { title: 'Creators', value: stats?.totalCreators ?? 0, icon: <Users className="h-5 w-5" /> },
    { title: 'Casts', value: stats?.totalCasts ?? 0, icon: <LayoutGrid className="h-5 w-5" /> },
    { title: 'Creeks', value: stats?.totalCreeks ?? 0, icon: <Home className="h-5 w-5" /> }
  ];
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to the modern admin dashboard</p>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <Card key={index}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-sm font-medium">{card.title}</p>
                  <h3 className="text-2xl font-bold mt-1">{card.value}</h3>
                </div>
                <div className="bg-primary/10 p-3 rounded-full">
                  {card.icon}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest actions in the system</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-4">
              {Array(5).fill(0).map((_, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <Users className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">New user registered</p>
                    <p className="text-xs text-muted-foreground">5 minutes ago</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="ghost" size="sm" className="ml-auto">View All Activity</Button>
          </CardFooter>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Latest Content</CardTitle>
            <CardDescription>Recent casts and content uploads</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Array(5).fill(0).map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-12 h-12 bg-muted rounded-md shrink-0"></div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Cast Title Example {i+1}</p>
                    <p className="text-xs text-muted-foreground">By Creator {i+1}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="ghost" size="sm" className="ml-auto">View All Content</Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

/**
 * Users Management Page Component
 */
const UsersManagementPage: React.FC = () => {
  const { data: users, isLoading } = useQuery({
    queryKey: ["/api/admin/users"],
    refetchOnWindowFocus: false,
  });
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">User Management</h1>
          <p className="text-muted-foreground">Manage user accounts and permissions</p>
        </div>
        <Button>Add User</Button>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
          <CardDescription>All registered users in the system</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted">
                  <th className="py-3 px-4 text-left font-medium">User</th>
                  <th className="py-3 px-4 text-left font-medium">Email</th>
                  <th className="py-3 px-4 text-left font-medium">Role</th>
                  <th className="py-3 px-4 text-left font-medium">Status</th>
                  <th className="py-3 px-4 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="py-4 px-4 text-center">Loading...</td>
                  </tr>
                ) : users && Array.isArray(users) && users.length > 0 ? (
                  users.map((user: any, index: number) => (
                    <tr key={user.id || index}>
                      <td className="py-3 px-4">{user.username}</td>
                      <td className="py-3 px-4">{user.email}</td>
                      <td className="py-3 px-4">
                        {user.is_admin ? (
                          <Badge>Admin</Badge>
                        ) : (
                          <Badge variant="outline">User</Badge>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {user.email_verified ? (
                          <Badge className="bg-green-500 text-white">Verified</Badge>
                        ) : (
                          <Badge variant="destructive">Unverified</Badge>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm">Edit</Button>
                          <Button variant="destructive" size="sm">Delete</Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-4 px-4 text-center">No users found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

/**
 * Merchandise Management Page Component
 */
const MerchandisePage: React.FC = () => {
  const { data: sources, isLoading } = useQuery({
    queryKey: ["/api/admin/merchandise-sources"],
    refetchOnWindowFocus: false,
  });
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Merchandise Sources</h1>
          <p className="text-muted-foreground">Manage merchandise and product sources</p>
        </div>
        <Button>Add Source</Button>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Sources</CardTitle>
          <CardDescription>All merchandise and product sources</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted">
                  <th className="py-3 px-4 text-left font-medium">Name</th>
                  <th className="py-3 px-4 text-left font-medium">URL</th>
                  <th className="py-3 px-4 text-left font-medium">Status</th>
                  <th className="py-3 px-4 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="py-4 px-4 text-center">Loading...</td>
                  </tr>
                ) : sources && Array.isArray(sources) && sources.length > 0 ? (
                  sources.map((source: any, index: number) => (
                    <tr key={source.id || index}>
                      <td className="py-3 px-4">{source.name}</td>
                      <td className="py-3 px-4">
                        <a 
                          href={source.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          {source.url}
                        </a>
                      </td>
                      <td className="py-3 px-4">
                        {source.active ? (
                          <Badge className="bg-green-500 text-white">Active</Badge>
                        ) : (
                          <Badge variant="destructive">Inactive</Badge>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm">Edit</Button>
                          <Button variant="destructive" size="sm">Delete</Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-4 px-4 text-center">No sources found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ModernUiEntry;