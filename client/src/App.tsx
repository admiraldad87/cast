import { Switch, Route, useLocation } from "wouter";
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
import EditCreator from "@/pages/edit-creator";
import AdminLayout from "@/components/admin/layout";
import AdminUsers from "@/pages/admin/users";
import AdminCasts from "@/pages/admin/casts";
import AdminCreators from "@/pages/admin/creators";
import MainLayout from "@/components/layout/main-layout";
import { useUser } from "@/hooks/use-user";

// Protected route wrapper component
function ProtectedRoute({ component: Component, requireAdmin = false, ...rest }: { 
  component: React.ComponentType<any>;
  requireAdmin?: boolean;
}) {
  const { user, isLoading } = useUser();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (!user || (requireAdmin && !user.isAdmin)) {
    setLocation("/login");
    return null;
  }

  return <Component {...rest} />;
}

function AdminRoute({ component: Component, ...rest }: { component: React.ComponentType<any> }) {
  return (
    <ProtectedRoute
      component={(props: any) => (
        <AdminLayout>
          <Component {...props} />
        </AdminLayout>
      )}
      requireAdmin
      {...rest}
    />
  );
}

function Router() {
  const { isLoading } = useUser();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  // Render AuthPage outside of MainLayout
  if (location === "/login") {
    return <AuthPage />;
  }

  // Admin routes
  if (location.startsWith("/admin")) {
    return (
      <Switch>
        <Route path="/admin" component={() => <AdminRoute component={AdminUsers} />} />
        <Route path="/admin/casts" component={() => <AdminRoute component={AdminCasts} />} />
        <Route path="/admin/creators" component={() => <AdminRoute component={AdminCreators} />} />
      </Switch>
    );
  }

  return (
    <MainLayout>
      <Switch>
        {/* Public routes */}
        <Route path="/" component={Home} />
        <Route path="/creators" component={Creators} />
        <Route path="/creator/:id" component={Creator} />

        {/* Protected routes */}
        <Route 
          path="/add-cast" 
          component={() => <ProtectedRoute component={AddCast} />} 
        />
        <Route 
          path="/profile" 
          component={() => <ProtectedRoute component={Profile} />} 
        />
        <Route 
          path="/edit-creator" 
          component={() => <ProtectedRoute component={EditCreator} />} 
        />

        {/* Fallback */}
        <Route component={NotFound} />
      </Switch>
    </MainLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;