import React from "react";
import { Switch, Route, useLocation } from "wouter";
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
import AdminLayout from "./components/admin/layout";
import MaintenancePage from "./pages/maintenance";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from 'react';
import CreatorDetailPage from "@/pages/creator-detail"; // Added import
import CollectionDetailPage from "@/pages/collection-detail"; // Added import for collections
import CreatorDashboard from "@/pages/creator-dashboard"; // Added import for creator dashboard
import NotificationsPage from "@/pages/notifications"; // Added import for notifications page
import AdminRoadmap from "@/pages/admin/roadmap"; // Added import for admin roadmap
import RoadmapPage from "@/pages/roadmap"; // Added import for public roadmap
import PopularCreeksPage from "@/pages/popular-creeks"; // Added import for popular creeks page
import FeaturedCastsPage from "@/pages/featured-casts"; // Added import for featured casts page
import AdminFeaturedCastsPage from "@/pages/admin/featured-casts"; // Added import for admin featured casts page
import SiteNotificationsAdmin from "@/pages/admin/site-notifications"; // Added import for site notifications admin
import CreekDetailsPage from "@/pages/creek-details"; // Added import for creek details page
import { getCreekIdFromSlug } from "@/utils/url-helpers"; // Import the helper function for creek slugs
import EditCast from "@/pages/edit-cast"; //Import the EditCast component

function LayoutWrapper({
  component: Component,
  layout: Layout,
  ...rest
}: {
  component: React.ComponentType<any>;
  layout: React.ComponentType<any>;
}) {
  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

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

  if (!user || (requireAdmin && !(user as any).isAdmin)) {
    sessionStorage.setItem("redirectUrl", window.location.pathname);
    window.location.href = "/login";
    return null;
  }

  return <LayoutWrapper component={Component} layout={Layout} {...rest} />;
}

function PublicRoute({
  component: Component,
  layout: Layout = MainLayout,
  ...rest
}: {
  component: React.ComponentType<any>;
  layout?: React.ComponentType<any>;
}) {
  return <LayoutWrapper component={Component} layout={Layout} {...rest} />;
}

function MaintenanceCheck({ children }: { children: React.ReactNode }) {
  const { user } = useUser();
  const { toast } = useToast();
  const [location] = useLocation();

  // List of paths that should be accessible during maintenance
  const publicPaths = ['/login', '/maintenance'];

  // Site settings query
  const { data: settings, isLoading } = useQuery({
    queryKey: ["/api/admin/site-settings"],
    queryFn: async () => {
      const response = await fetch("/api/admin/site-settings");
      if (!response.ok) throw new Error("Failed to fetch site settings");
      return response.json();
    },
  });

  useEffect(() => {
    if (settings?.maintenanceMode && (user as any)?.isAdmin) {
      toast({
        title: "Maintenance Mode Active",
        description: "The site is currently in maintenance mode. Only administrators can access it.",
        variant: "destructive",
        duration: 5000,
      });
    }
  }, [settings?.maintenanceMode, user, toast]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  // Check if current path should be accessible during maintenance
  const isPublicPath = publicPaths.some(path => location.startsWith(path));

  if (settings?.maintenanceMode && !(user as any)?.isAdmin && !isPublicPath) {
    return <MaintenancePage />;
  }

  return children;
}

function Router() {
  return (
    <MaintenanceCheck>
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
          path="/admin/achievements"
          component={() => (
            <ProtectedRoute
              component={AchievementsAdmin}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/awards"
          component={() => (
            <Suspense
              fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                  <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                </div>
              }
            >
              <ProtectedRoute
                component={lazy(() => import("./pages/admin/awards"))}
                requireAdmin
                layout={AdminLayout}
              />
            </Suspense>
          )}
        />
        <Route
          path="/admin/roadmap"
          component={() => (
            <ProtectedRoute
              component={AdminRoadmap}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/verification-requests"
          component={() => (
            <ProtectedRoute
              component={VerificationRequestsPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/site-settings"
          component={() => (
            <Suspense
              fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                  <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                </div>
              }
            >
              <ProtectedRoute
                component={lazy(() => import("@/pages/admin/site-settings"))}
                requireAdmin
                layout={AdminLayout}
              />
            </Suspense>
          )}
        />
        <Route
          path="/admin/email"
          component={() => (
            <Suspense
              fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                  <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                </div>
              }
            >
              <ProtectedRoute
                component={lazy(() => import("@/pages/admin/email"))}
                requireAdmin
                layout={AdminLayout}
              />
            </Suspense>
          )}
        />
        <Route
          path="/admin/email-diagnostics"
          component={() => (
            <Suspense
              fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                  <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                </div>
              }
            >
              <ProtectedRoute
                component={lazy(() => import("@/pages/admin/email-diagnostics"))}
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
          path="/collections/:id"
          component={() => <ProtectedRoute component={CollectionDetailPage} />}
        />
        <Route
          path="/add-cast"
          component={() => <PublicRoute component={AddCast} />}
        />
        <Route
          path="/edit-cast/:id"
          component={() => <PublicRoute component={EditCast} />}
        />
        <Route
          path="/creeks"
          component={() => <PublicRoute component={CreeksPage} />}
        />
        {/* Support both numeric IDs and slug-based URLs */}
        <Route
          path="/creek/:slug"
          component={() => <PublicRoute component={CreekDetailsPage} />}
        />
        <Route
          path="/profile"
          component={() => <ProtectedRoute component={Profile} />}
        />
        <Route
          path="/edit-creator"
          component={() => <ProtectedRoute component={EditCreator} />}
        />
        <Route
          path="/creator-dashboard/:id?"
          component={() => <ProtectedRoute component={CreatorDashboard} />}
        />
        <Route
          path="/verify-creator/:id"
          component={() => <ProtectedRoute component={VerifyCreatorPage} />}
        />
        <Route
          path="/notifications"
          component={() => <ProtectedRoute component={NotificationsPage} />}
        />
        <Route
          path="/roadmap"
          component={() => <PublicRoute component={RoadmapPage} />}
        />
        <Route
          path="/popular-creeks"
          component={() => <PublicRoute component={PopularCreeksPage} />}
        />
        <Route
          path="/featured-casts"
          component={() => <PublicRoute component={FeaturedCastsPage} />}
        />
        <Route
          path="/admin/featured-casts"
          component={() => (
            <ProtectedRoute
              component={AdminFeaturedCastsPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/site-notifications"
          component={() => (
            <ProtectedRoute
              component={SiteNotificationsAdmin}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/tutorial-management"
          component={() => (
            <Suspense
              fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                  <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                </div>
              }
            >
              <ProtectedRoute
                component={lazy(() => import("@/pages/admin/tutorial-management"))}
                requireAdmin
                layout={AdminLayout}
              />
            </Suspense>
          )}
        />

        {/* Public routes - MainLayout */}
        <Route path="/" component={() => <PublicRoute component={Home} />} />
        <Route
          path="/creators"
          component={() => <PublicRoute component={Creators} />}
        />
        <Route
          path="/faq"
          component={() => <PublicRoute component={FAQPage} />}
        />
        <Route
          path="/creator/:id"
          component={() => <PublicRoute component={CreatorDetailPage} />} /> {/* Legacy numeric ID route */}
        <Route
          path="/creator/@:username"
          component={() => <PublicRoute component={CreatorDetailPage} />} /> {/* New @username format */}

        {/* Fallback - MainLayout */}
        <Route component={() => <PublicRoute component={NotFound} />} />
      </Switch>
    </MaintenanceCheck>
  );
}

import { ThemeProvider } from "@/hooks/use-theme";
import { OnboardingTutorial } from "@/components/tutorial/onboarding-tutorial";
import { RouteTutorialHandler } from "@/components/tutorial/route-tutorial-handler";

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <Router />
        {/* Route-based tutorial trigger system */}
        <RouteTutorialHandler />
        <Toaster />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

import MainLayout from "@/components/layout/main-layout";
import AdminUsers from "@/pages/admin/users";
import AdminCasts from "@/pages/admin/casts";
import AdminCreators from "@/pages/admin/creators";
import CreekManagement from "@/components/admin/creek-management";
import AdminCategories from "@/pages/admin/categories";
import BlogCategories from "@/pages/admin/blog-categories";
import PermissionsMatrix from "@/pages/admin/permissions";
import AdminMenu from "@/pages/admin/menu";
import AdminPage from "@/pages/admin";
import CreeksPage from "./pages/creeks";
import AdminBassCoins from "@/pages/admin/bass-coins";
import AchievementsAdmin from "@/pages/admin/achievements";
import VerificationRequestsPage from "@/pages/admin/verification-requests";
import VerifyCreatorPage from "@/pages/verify-creator";
import FAQPage from "@/pages/faq";


export default App;