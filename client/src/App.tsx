import { Switch, Route } from "wouter";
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
import MainLayout from "@/components/layout/main-layout";
import { useUser } from "@/hooks/use-user";
import AdminMenu from "@/pages/admin/menu";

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
    window.location.href = "/login";
    return null;
  }

  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={Home} />
      <Route path="/login" component={AuthPage} />

      {/* Protected routes under /main */}
      <Route path="/main/admin">
        <AdminLayout>
          <Switch>
            <Route path="/main/admin" component={AdminUsers} />
            <Route path="/main/admin/users" component={AdminUsers} />
            <Route path="/main/admin/casts" component={AdminCasts} />
            <Route path="/main/admin/creators" component={AdminCreators} />
            <Route path="/main/admin/creeks" component={CreekManagement} />
            <Route path="/main/admin/menu" component={AdminMenu} />
          </Switch>
        </AdminLayout>
      </Route>

      {/* Other protected routes */}
      <Route path="/main" component={() => <ProtectedRoute component={Home} />} />
      <Route path="/main/collections" component={() => <ProtectedRoute component={Collections} />} />
      <Route path="/main/add-cast" component={() => <ProtectedRoute component={AddCast} />} />
      <Route path="/main/profile" component={() => <ProtectedRoute component={Profile} />} />
      <Route path="/main/edit-creator" component={() => <ProtectedRoute component={EditCreator} />} />

      {/* Public creator routes */}
      <Route path="/main/creators" component={Creators} />
      <Route path="/main/creator/:id" component={Creator} />

      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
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