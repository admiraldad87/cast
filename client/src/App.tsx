import { Switch, Route } from "wouter";
import { lazy, Suspense } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import AddCast from "@/pages/add-cast";
import Creator from "@/pages/creator";
import Creators from "@/pages/creators";
import AuthPage from "@/pages/auth-page";
import Profile from "@/pages/profile";
import Collections from "@/pages/collections";
import EditCreator from "@/pages/edit-creator";
import AdminLayout from "@/components/admin/layout";
import AdminUsers from "@/pages/admin/users";
import AdminCasts from "@/pages/admin/casts";
import AdminCreators from "@/pages/admin/creators";
import CreekManagement from "@/components/admin/creek-management";
import AdminCategories from "@/pages/admin/categories";
import BlogCategories from "@/pages/admin/blog-categories";
import PermissionsMatrix from "@/pages/admin/permissions";
import MainLayout from "@/components/layout/main-layout";
import { useUser } from "@/hooks/use-user";
import AdminMenu from "@/pages/admin/menu";
import AdminPage from "@/pages/admin";
import CreeksPage from "./pages/creeks";
import AdminBassCoins from "@/pages/admin/bass-coins"; // Added import
import { useQuery } from "@tanstack/react-query"; // Added import

// Protected route wrapper component
function ProtectedRoute({ 
  component: Component,
  requireAdmin = false,
  layout: Layout = MainLayout,
  ...rest 
}: { 
  component: React.ComponentType<any>;
  requireAdmin?: boolean;
  layout?: React.ComponentType<any>;
}) {
  const { user, isLoading } = useUser();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (!user || (requireAdmin && !user.isAdmin)) {
    sessionStorage.setItem('redirectUrl', window.location.pathname);
    window.location.href = "/login";
    return null;
  }

  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

// Wrap non-protected routes with MainLayout
function PublicRoute({ 
  component: Component,
  layout: Layout = MainLayout,
  ...rest 
}: {
  component: React.ComponentType<any>;
  layout?: React.ComponentType<any>;
}) {
  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

function Router() {
  return (
    <Switch>
      {/* Auth page - no layout */}
      <Route path="/login" component={AuthPage} />
      <Route path="/maintenance" component={MaintenancePage} />

      {/* Admin routes - AdminLayout */}
      <Route 
        path="/admin"
        component={() => (
          <ProtectedRoute 
            component={AdminPage}
            requireAdmin
            layout={AdminLayout}
          />
        )} 
      />
      <Route 
        path="/admin/users"
        component={() => (
          <ProtectedRoute 
            component={AdminUsers} 
            requireAdmin 
            layout={AdminLayout}
          />
        )} 
      />
      <Route 
        path="/admin/menu"
        component={() => (
          <ProtectedRoute 
            component={AdminMenu} 
            requireAdmin 
            layout={AdminLayout}
          />
        )} 
      />
      <Route 
        path="/admin/casts"
        component={() => (
          <ProtectedRoute 
            component={AdminCasts} 
            requireAdmin 
            layout={AdminLayout}
          />
        )} 
      />
      <Route 
        path="/admin/creators"
        component={() => (
          <ProtectedRoute 
            component={AdminCreators} 
            requireAdmin 
            layout={AdminLayout}
          />
        )} 
      />
      <Route 
        path="/admin/creeks"
        component={() => (
          <ProtectedRoute 
            component={CreekManagement} 
            requireAdmin 
            layout={AdminLayout}
          />
        )} 
      />
      <Route 
        path="/admin/categories"
        component={() => (
          <ProtectedRoute 
            component={AdminCategories} 
            requireAdmin 
            layout={AdminLayout}
          />
        )} 
      />
      {/* New Blog Management Routes */}
      <Route 
        path="/admin/blog-categories"
        component={() => (
          <ProtectedRoute 
            component={BlogCategories} 
            requireAdmin 
            layout={AdminLayout}
          />
        )} 
      />
      <Route 
        path="/admin/permissions"
        component={() => (
          <ProtectedRoute 
            component={PermissionsMatrix} 
            requireAdmin 
            layout={AdminLayout}
          />
        )} 
      />
      <Route 
        path="/admin/bass-coins"
        component={() => (
          <ProtectedRoute 
            component={AdminBassCoins} 
            requireAdmin 
            layout={AdminLayout}
          />
        )} 
      />
      <Route 
        path="/admin/site-settings"
        component={() => (
          <Suspense fallback={
            <div className="flex items-center justify-center min-h-[50vh]">
              <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
            </div>
          }>
            <ProtectedRoute 
              component={lazy(() => import("@/pages/admin/site-settings"))}
              requireAdmin 
              layout={AdminLayout}
            />
          </Suspense>
        )} 
      />


      {/* Protected routes - MainLayout */}
      <Route 
        path="/collections" 
        component={() => <ProtectedRoute component={Collections} />} 
      />
      <Route 
        path="/add-cast" 
        component={() => <ProtectedRoute component={AddCast} />} 
      />
      <Route 
        path="/creeks" 
        component={() => <ProtectedRoute component={CreeksPage} />} 
      />
      <Route 
        path="/profile" 
        component={() => <ProtectedRoute component={Profile} />} 
      />
      <Route 
        path="/edit-creator" 
        component={() => <ProtectedRoute component={EditCreator} />} 
      />

      {/* Public routes - MainLayout */}
      <Route path="/" component={() => <PublicRoute component={Home} />} />
      <Route path="/creators" component={() => <PublicRoute component={Creators} />} />
      <Route path="/creator/:id" component={() => <PublicRoute component={Creator} />} />

      {/* Fallback - MainLayout */}
      <Route component={() => <PublicRoute component={NotFound} />} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
      <Toaster />
    </QueryClientProvider>
  );
}

function AppContent() {
  const { data: settings, isLoading, error } = useQuery({
    queryKey: ['site-settings'],
    queryFn: async () => {
      const response = await fetch('/api/site-settings');
      if (!response.ok) {
        console.error('Failed to fetch site settings:', response.status);
        throw new Error('Failed to fetch site settings');
      }
      return response.json();
    },
    // Disable caching for maintenance mode checks
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    retry: 3,
  });

  const { user, isLoading: userLoading } = useUser();

  // Show loading state while checking maintenance mode
  if (isLoading || userLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  // Handle fetch errors gracefully
  if (error) {
    console.error('Error fetching site settings:', error);
    // If we can't determine maintenance mode, let the user proceed
    return <Router />;
  }

  // Only redirect to maintenance page if:
  // 1. We have valid settings
  // 2. Maintenance mode is active
  // 3. User is not admin
  // 4. We're not already on the maintenance page
  // 5. Not accessing essential paths
  const currentPath = window.location.pathname;
  const essentialPaths = ['/maintenance', '/login', '/api/site-settings'];

  if (settings?.maintenanceMode && 
      !user?.isAdmin && 
      !essentialPaths.includes(currentPath)) {
    console.log('Redirecting to maintenance page:', {
      maintenanceMode: settings.maintenanceMode,
      isAdmin: user?.isAdmin,
      currentPath: currentPath
    });
    window.location.href = '/maintenance';
    return null;
  }

  return <Router />;
}

// Import MaintenancePage component at the top of the file
import MaintenancePage from './pages/maintenance';

export default App;