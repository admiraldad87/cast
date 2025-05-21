import React from "react";
import { Switch, Route, useLocation, Redirect } from "wouter";
import { lazy, Suspense } from "react";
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
import MaintenancePage from "./pages/maintenance";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from 'react';
import { WebSocketProvider } from "./contexts/websocket-context";
import { NotificationProvider } from "@/hooks/use-notifications";
import AdminDashboardRouter from '@/pages/admin/newdashboard/router';
import Dashboard from '@/pages/admin/newdashboard/dashboard';
import MerchandisePage from '@/pages/admin/newdashboard/merchandise';
import UsersManagementPage from '@/pages/admin/newdashboard/users';
import CreatorDetailPage from "@/pages/creator-detail";
import CollectionDetailPage from "@/pages/collection-detail";
import CreatorDashboard from "@/pages/creator-dashboard";
import NotificationsPage from "@/pages/notifications";
import NotificationsTestPage from "@/pages/notifications-test";
// Import these components directly to avoid lazy loading issues
import MerchandiseSourcesSimplePage from "@/pages/admin/merchandise-sources-simple";
import LazyLoadManagerPage from "@/pages/admin/lazy-load-manager";
import LazyLoadFixPage from "@/pages/admin/lazy-load-fix";
import PageTesterPage from "@/pages/admin/page-tester";
import NotificationPreferencesPage from "@/pages/notification-preferences";
import ApiTesterPage from "@/pages/api-tester";
import AdminRoadmap from "@/pages/admin/roadmap";
import RoadmapPage from "@/pages/roadmap";
import PopularCreeksPage from "@/pages/popular-creeks";
import FeaturedCastsPage from "@/pages/featured-casts";
import AdminFeaturedCastsPage from "@/pages/admin/featured-casts";
import SiteNotificationsAdmin from "@/pages/admin/site-notifications";
import CreatorTypeManager from "@/pages/admin/creator-types";
import CreatorLevelManager from "@/pages/admin/creator-levels";
import CreatorImportPage from "@/pages/admin/creator-import";
import CreekDetailsPage from "@/pages/creek-details";
import { getCreekIdFromSlug } from "@/utils/url-helpers";
import EditCast from "@/pages/edit-cast";
import TournamentsPage from "@/pages/admin/tournaments";
import LuresPage from "@/pages/lures";
import AdminLuresPage from "@/pages/admin/lures";
import LureFormPage from "@/pages/admin/lure-form";
import LurePriceTrackerPage from "@/pages/lures/price-tracker";
import AdminTackleSourcesPage from "@/pages/admin/tackle-sources";
import ThemeManager from "@/pages/admin/theme-manager";
import ThemeManagementPage from "@/pages/admin/theme-management";
import AdminTemplate from "@/pages/admin/template";
import MerchandiseSourcesPage from "@/pages/admin/merchandise-sources";
import CreekImport from "@/pages/admin/creek-import";
import ModernUiEntry from "@/pages/admin/modern-ui-entry";
import PurposePage from "@/pages/purpose";
import BlogPage from "@/pages/blog";
import BlogPostPage from "@/pages/blog-post";
import EmailVerificationPage from "@/pages/email-verification";
import BassCoinsPage from "@/pages/bass-coins";
// CMS Pages
import CmsPagesAdmin from "@/pages/admin/pages";
import PageEditorPage from "@/pages/admin/pages/new";
import CMSPageView from "@/pages/cms-page";
// Removed TrendingLocationsPage import
// Removed WordPressPage import - replaced with custom CMS

import MainLayout from "@/components/layout/main-layout";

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

  const publicPaths = ['/login', '/maintenance'];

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
        <Route path="/login" component={AuthPage} />
        <Route path="/auth-test" component={() => <PublicRoute component={AuthTestPage} />} />
        <Route path="/maintenance" component={MaintenancePage} />
        <Route path="/verify-email" component={EmailVerificationPage} />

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
          path="/admin/modern-dashboard"
          component={() => (
            <ProtectedRoute
              component={ModernUiEntry}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        
        {/* New Admin Dashboard Entry Point */}
        <Route
          path="/admin/new"
          component={() => (
            <ProtectedRoute
              component={ModernUiEntry}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/new/dashboard"
          component={() => (
            <ProtectedRoute
              component={ModernUiEntry}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/new/merchandise"
          component={() => (
            <ProtectedRoute
              component={ModernUiEntry}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/new/users"
          component={() => (
            <ProtectedRoute
              component={ModernUiEntry}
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
          path="/admin/media"
          component={() => (
            <Suspense
              fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                  <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                </div>
              }
            >
              <ProtectedRoute
                component={lazy(() => import("@/pages/admin/media-library"))}
                requireAdmin
                layout={AdminLayout}
              />
            </Suspense>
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
        <Route
          path="/creek/:slug"
          component={() => <PublicRoute component={CreekDetailsPage} />}
        />
        <Route
          path="/profile"
          component={() => <ProtectedRoute component={Profile} />}
        />
        <Route
          path="/bass-coins"
          component={() => <ProtectedRoute component={BassCoinsPage} />}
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
          path="/notification-preferences"
          component={() => <ProtectedRoute component={NotificationPreferencesPage} />}
        />
        <Route
          path="/notifications-test"
          component={() => <ProtectedRoute component={NotificationsTestPage} />}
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
          path="/lures"
          component={() => <PublicRoute component={LuresPage} />}
        />
        <Route
          path="/lures/price-tracker"
          component={() => <PublicRoute component={LurePriceTrackerPage} />}
        />
        <Route
          path="/lures/:id"
          component={() => {
            return (
              <Suspense
                fallback={
                  <div className="flex items-center justify-center min-h-[50vh]">
                    <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                  </div>
                }
              >
                <PublicRoute component={lazy(() => import("@/pages/lures/[id]"))} />
              </Suspense>
            );
          }}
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
          path="/admin/tournaments"
          component={() => (
            <ProtectedRoute
              component={TournamentsPage}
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
          path="/admin/tackle-sources"
          component={() => (
            <ProtectedRoute
              component={AdminTackleSourcesPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/template"
          component={() => (
            <ProtectedRoute
              component={AdminTemplate}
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
          path="/admin/lures/new"
          component={() => (
            <ProtectedRoute
              component={LureFormPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/lures/edit/:id"
          component={() => (
            <ProtectedRoute
              component={LureFormPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/themes"
          component={() => (
            <ProtectedRoute
              component={ThemeManager}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/theme-management"
          component={() => (
            <ProtectedRoute
              component={ThemeManagementPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/creek-import"
          component={() => (
            <ProtectedRoute
              component={CreekImport}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/creek-management"
          component={() => (
            <ProtectedRoute
              component={CreekManagement}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/creator-types"
          component={() => (
            <ProtectedRoute
              component={CreatorTypeManager}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/creator-levels"
          component={() => (
            <ProtectedRoute
              component={CreatorLevelManager}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/creator-import"
          component={() => (
            <ProtectedRoute
              component={CreatorImportPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/pages"
          component={() => (
            <ProtectedRoute
              component={CmsPagesAdmin}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/pages/new"
          component={() => (
            <ProtectedRoute
              component={PageEditorPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/pages/edit/:id"
          component={(props) => {
            // Wouter adds params as a top-level property to the component props
            const pageId = props.params?.id;
            return (
              <ProtectedRoute
                component={() => <PageEditorPage editId={pageId} />}
                requireAdmin
                layout={AdminLayout}
              />
            );
          }}
        />
        <Route
          path="/admin/notification-testing"
          component={() => (
            <Suspense
              fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                  <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                </div>
              }
            >
              <ProtectedRoute
                component={lazy(() => import("@/pages/admin/notification-testing"))}
                requireAdmin
                layout={AdminLayout}
              />
            </Suspense>
          )}
        />
        <Route
          path="/admin/tackle-sources"
          component={() => (
            <ProtectedRoute
              component={AdminTackleSourcesPage}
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
          path="/admin/merchandise-sources-simple"
          component={() => (
            <ProtectedRoute
              component={MerchandiseSourcesSimplePage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />

        <Route
          path="/admin/lazy-load-manager"
          component={() => (
            <ProtectedRoute
              component={LazyLoadManagerPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/lazy-load-fix"
          component={() => (
            <ProtectedRoute
              component={LazyLoadFixPage}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/page-tester"
          component={() => <PageTesterPage />}
        />
        <Route
          path="/api-tester"
          component={() => <ApiTesterPage />}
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
        <Route
          path="/admin/seo-manager"
          component={() => (
            <ProtectedRoute
              component={SEOManager}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/admin/wordpress"
          component={() => (
            <Suspense
              fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                  <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
                </div>
              }
            >
              <ProtectedRoute
                component={lazy(() => import("@/pages/admin/wordpress"))}
                requireAdmin
                layout={AdminLayout}
              />
            </Suspense>
          )}
        />

        <Route path="/" component={() => <PublicRoute component={Home} />} />
        <Route
          path="/purpose"
          component={() => <PublicRoute component={PurposePage} />}
        />
        <Route
          path="/blog"
          component={() => <PublicRoute component={BlogPage} />}
        />
        <Route
          path="/blog/:slug"
          component={() => <PublicRoute component={BlogPostPage} />}
        />
        {/* Removed /page/:slug route in favor of /p/:slug route */}
        <Route
          path="/admin/wordpress"
          component={() => (
            <ProtectedRoute
              component={lazy(() => import("@/pages/admin/wordpress"))}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/creators"
          component={() => <PublicRoute component={Creators} />}
        />
        <Route
          path="/faq"
          component={() => <PublicRoute component={FAQPage} />}
        />
        <Route
          path="/admin/faq-management"
          component={() => (
            <ProtectedRoute
              component={FAQManagement}
              requireAdmin
              layout={AdminLayout}
            />
          )}
        />
        <Route
          path="/creator/:id"
          component={() => <PublicRoute component={CreatorDetailPage} />}
        />
        <Route
          path="/creator/@:username"
          component={() => <PublicRoute component={CreatorDetailPage} />}
        />
        {/* CMS Pages */}
        <Route
          path="/p/:slug"
          component={() => <PublicRoute component={CMSPageView} />}
        />
        {/* Removed trending locations route */}
        <Route component={() => <PublicRoute component={NotFound} />} />
      </Switch>
    </MaintenanceCheck>
  );
}

import { ThemeProvider } from "@/hooks/use-theme";
import { OnboardingTutorial } from "@/components/tutorial/onboarding-tutorial";
import { RouteTutorialHandler } from "@/components/tutorial/route-tutorial-handler";
import ClearMenuCache from "./clear-menu-cache";
import { BackgroundRefresher } from "@/components/utils/background-refresher";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HelmetProvider>
        <ThemeProvider>
          <WebSocketProvider>
            <NotificationProvider>
              {/* New Mobile-Inspired Admin Dashboard - only activates on /#!/ routes */}
              <AdminDashboardRouter />
              <Router />
              <RouteTutorialHandler />
              <ClearMenuCache /> {/* Add this to clear the menu cache */}
              <BackgroundRefresher /> {/* Automatically refresh data every 70 seconds */}
              <Toaster />
            </NotificationProvider>
          </WebSocketProvider>
        </ThemeProvider>
      </HelmetProvider>
    </QueryClientProvider>
  );
}

// MainLayout is already imported above
import AdminUsers from "@/pages/admin/users";
import AdminCasts from "@/pages/admin/casts";
import AdminCreators from "@/pages/admin/creators";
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
import FAQManagement from "@/pages/admin/faq-management"; 
import SEOManager from "@/pages/admin/seo-manager";
import CreekManagement from "@/pages/admin/creek-management";


export default App;