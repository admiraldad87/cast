import React, { lazy, Suspense } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import AddCast from "@/pages/add-cast";
import Creator from "@/pages/creator";
import Creators from "@/pages/creators";
import AuthPage from "@/pages/auth-page";
import AuthTestPage from "@/pages/auth-test";
import Profile from "@/pages/profile";
import Collections from "@/pages/collections";
import EditCreator from "@/pages/edit-creator";
import AdminLayout from "./components/admin/layout";
import AdminPage from "@/pages/admin";
import AdminLuresPage from "@/pages/admin/lures";
import { AdminLureEditPage } from "@/pages/admin/lures/edit/[id]";
import AdminCronJobsPage from "@/pages/admin/cron-jobs";

import MaintenancePage from "./pages/maintenance";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from 'react';
import { WebSocketProvider } from "./contexts/websocket-context";
import { NotificationProvider } from "@/hooks/use-notifications";
import CreatorDetailPage from "@/pages/creator-detail";
import CollectionDetailPage from "@/pages/collection-detail";
import CreatorDashboard from "@/pages/creator-dashboard";
import NotificationsPage from "@/pages/notifications";
import NotificationsTestPage from "@/pages/notifications-test";
import MainLayout from "@/components/layout/main-layout";

// Lure Encyclopedia Pages
import LuresPage from "@/pages/lures/index";
import LureDetailPage from "@/pages/lures/[id]";
import LureDetailSEOPage from "@/pages/lures/lure-detail";

// Standard protected route component
function ProtectedRoute({
  component: Component,
  requireAdmin = false,
  layout: Layout = MainLayout,
  ...rest
}: {
  component: React.ComponentType<any>;
  requireAdmin?: boolean;
  layout?: React.ComponentType<any>;
  [key: string]: any;
}) {
  const { user, isLoading } = useUser();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading) {
      // Check if user exists and has required permissions
      if (!user || user.id === undefined) {
        // Only redirect if we're not already on the login page
        if (window.location.pathname !== '/login') {
          sessionStorage.setItem("redirectUrl", window.location.pathname);
          setLocation("/login");
        }
        return;
      }

      // Check admin requirement
      if (requireAdmin && !user.isAdmin) {
        // Only redirect if we're not already on the home page
        if (window.location.pathname !== '/') {
          setLocation("/");
        }
        return;
      }
    }
  }, [user?.id, user?.isAdmin, isLoading, requireAdmin, setLocation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  // If user doesn't meet requirements, show loading while redirect happens
  if (!user || user.id === undefined || (requireAdmin && !user.isAdmin)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

function PublicRoute({
  component: Component,
  layout: Layout = MainLayout,
  ...rest
}: {
  component: React.ComponentType<any>;
  layout?: React.ComponentType<any>;
  [key: string]: any;
}) {
  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

const VerificationRequestsPage = lazy(() => import("@/pages/admin/verification-requests"));
const AdminDocumentation = lazy(() => import("@/pages/admin/documentation"));

function Router() {
  return (
    <Switch>
      <Route path="/login" component={AuthPage} />
      <Route path="/auth-test" component={() => <PublicRoute component={AuthTestPage} />} />
      <Route path="/maintenance" component={MaintenancePage} />

      {/* Admin routes */}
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
      {/* Admin lures routes */}
      <Route
        path="/admin/lures/edit/:id"
        component={() => (
          <ProtectedRoute
            component={AdminLureEditPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/lures"
        component={() => (
          <ProtectedRoute
            component={AdminLuresPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/cron-jobs"
        component={() => (
          <ProtectedRoute
            component={AdminCronJobsPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
            path="/admin/verification-requests"
            component={() => (
              <ProtectedRoute
                component={() => (
                  <Suspense
                    fallback={
                      <div className="flex items-center justify-center min-h-[50vh]">
                        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                      </div>
                    }
                  >
                    <VerificationRequestsPage />
                  </Suspense>
                )}
                requireAdmin
                layout={AdminLayout}
              />
            )}
          />
          <Route
            path="/admin/documentation"
            component={() => (
              <ProtectedRoute
                component={() => (
                  <Suspense
                    fallback={
                      <div className="flex items-center justify-center min-h-[50vh]">
                        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                      </div>
                    }
                  >
                    <AdminDocumentation />
                  </Suspense>
                )}
                requireAdmin
                layout={AdminLayout}
              />
            )}
          />

      {/* Public routes */}
      <Route path="/" component={() => <PublicRoute component={Home} />} />
      <Route path="/add-cast" component={() => <PublicRoute component={AddCast} />} />
      <Route path="/creators" component={() => <PublicRoute component={Creators} />} />
      <Route path="/creator/:id" component={() => <PublicRoute component={Creator} />} />
      <Route path="/profile" component={() => <ProtectedRoute component={Profile} />} />
      <Route path="/collections" component={() => <ProtectedRoute component={Collections} />} />

      {/* Lure Encyclopedia */}
      <Route path="/lure/:species/:maker/:name" component={() => <PublicRoute component={LureDetailSEOPage} />} />
      <Route path="/lure/:brand/:name/:id" component={() => <PublicRoute component={LureDetailPage} />} />
      <Route path="/lures/:id" component={() => <PublicRoute component={LureDetailPage} />} />
      <Route path="/lures" component={() => <PublicRoute component={LuresPage} />} />

      {/* 404 fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HelmetProvider>
        <WebSocketProvider>
          <NotificationProvider>
            <Router />
            <Toaster />
          </NotificationProvider>
        </WebSocketProvider>
      </HelmetProvider>
    </QueryClientProvider>
  );
}