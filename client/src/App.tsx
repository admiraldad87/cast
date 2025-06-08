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
import AdminDocumentationPage from "@/pages/admin/documentation";
import AdminTournamentsPage from "@/pages/admin/tournaments";
import TournamentDetailPage from "@/pages/admin/tournament-detail";
import TournamentsPage from "@/pages/tournaments";
import PublicTournamentPage from "@/pages/tournament-public";
import TournamentSubmitPage from "@/pages/tournament-submit";

// Additional admin pages
import PagesAdmin from "@/pages/admin/pages";
import SEOManager from "@/pages/admin/seo-manager";
import AdminUsers from "@/pages/admin/users";
import Categories from "@/pages/admin/categories";
import SiteSettings from "@/pages/admin/site-settings";
import ThemeManager from "@/pages/admin/theme-manager";
import SiteNotificationsAdmin from "@/pages/admin/site-notifications";
import MerchandiseSourcesPage from "@/pages/admin/merchandise-sources";
import MediaManager from "@/pages/admin/media";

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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (!user || (requireAdmin && !(user as any).isAdmin)) {
    sessionStorage.setItem("redirectUrl", window.location.pathname);
    window.location.href = "/login";
    return null;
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
        path="/admin/documentation"
        component={() => (
          <ProtectedRoute
            component={AdminDocumentationPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/tournaments"
        component={() => (
          <ProtectedRoute
            component={AdminTournamentsPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/tournament/:id"
        component={() => (
          <ProtectedRoute
            component={TournamentDetailPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/pages"
        component={() => (
          <ProtectedRoute
            component={PagesAdmin}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/seo"
        component={() => (
          <ProtectedRoute
            component={SEOManager}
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
        path="/admin/categories"
        component={() => (
          <ProtectedRoute
            component={Categories}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/settings"
        component={() => (
          <ProtectedRoute
            component={SiteSettings}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/theme"
        component={() => (
          <ProtectedRoute
            component={ThemeManager}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/notifications"
        component={() => (
          <ProtectedRoute
            component={SiteNotificationsAdmin}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/merchandise-sources"
        component={() => (
          <ProtectedRoute
            component={MerchandiseSourcesPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/media"
        component={() => (
          <ProtectedRoute
            component={MediaManager}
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
      
      {/* Tournament routes */}
      <Route path="/tournaments" component={() => <PublicRoute component={TournamentsPage} />} />
      <Route path="/tournament/:id" component={() => <PublicRoute component={PublicTournamentPage} />} />
      <Route path="/tournament/:id/submit" component={() => <ProtectedRoute component={TournamentSubmitPage} />} />
      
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