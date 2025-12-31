import React, { lazy, Suspense } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import FinalTest from "@/pages/admin/final-test";
import SimpleTest from "@/pages/simple-test";
import TestGenerator from "@/pages/admin/test-generator";
import Home from "@/pages/home";
import AddCast from "@/pages/add-cast";
import CastsPage from "@/pages/casts";
import Creator from "@/pages/creator";
import Creators from "@/pages/creators";
import AuthPage from "@/pages/auth-page";
import AuthTestPage from "@/pages/auth-test";
import Profile from "@/pages/profile";
import Collections from "@/pages/collections";
import EditCreator from "@/pages/edit-creator";
import AdminLayout from "./components/admin/layout";
import AdminPage from "@/pages/admin";
import AdminDashboardNew from "@/pages/admin/dashboard-new";
import AdminLuresPage from "@/pages/admin/lures";
import { AdminLureEditPage } from "@/pages/admin/lures/edit/[id]";
import AdminCronJobsPage from "@/pages/admin/cron-jobs";
import AdminDocumentationPage from "@/pages/admin/documentation";
import AdminTournamentsPage from "@/pages/admin/tournaments";
import TournamentDetailPage from "@/pages/admin/tournament-detail";
import TournamentsPage from "@/pages/tournaments";
import CreateTournamentPage from "@/pages/create-tournament";
import EditTournamentPage from "@/pages/edit-tournament";
import PublicTournamentPage from "@/pages/tournament-public";
import TournamentSubmitPage from "@/pages/tournament-submit";
import TournamentDetailPagePublic from "@/pages/tournament-detail";
import MyTournamentsPage from "@/pages/my-tournaments";

// Additional admin pages
import PagesAdmin from "@/pages/admin/pages";
import SEOManager from "@/pages/admin/seo-manager";
import AdminUsers from "@/pages/admin/users";
import Categories from "@/pages/admin/categories";
import SiteSettings from "@/pages/admin/site-settings";
import ThemeManager from "@/pages/admin/theme-manager";
import SiteNotificationsAdmin from "@/pages/admin/site-notifications";
import MerchandiseSourcesPage from "@/pages/admin/merchandise-sources";
import MediaManager from "@/pages/admin/media-library";
import PermissionsMatrix from "@/pages/admin/permissions";
import AdminBassCoinsPage from "@/pages/admin/bass-coins";
import AdminMenu from "@/pages/admin/menu";
import { DatabaseAdminPage } from "@/pages/admin/database-admin";
import AdminCreators from "@/pages/admin/creators";
import CreatorTypes from "@/pages/admin/creator-types";
import CreatorLevels from "@/pages/admin/creator-levels";
import CreatorImport from "@/pages/admin/creator-import";
import AdminCasts from "@/pages/admin/casts";
import EmailPage from "@/pages/admin/email";
import RoadmapPage from "@/pages/admin/roadmap";
import TutorialManagement from "@/pages/admin/tutorial-management";
import FAQManagement from "@/pages/admin/faq-management";
import LazyLoadManager from "@/pages/admin/lazy-load-manager";
import PagesIndex from "@/pages/admin/pages/index";
import PagesNew from "@/pages/admin/pages/new";
import AchievementsPage from "@/pages/admin/achievements";
import CreekManagement from "@/pages/admin/creek-management";
import ThemeManagement from "@/pages/admin/theme-management";
import BlogCategories from "@/pages/admin/blog-categories";
import VerificationRequests from "@/pages/admin/verification-requests";
import TestingReports from "@/pages/admin/testing-reports";
import RedirectManagement from "@/pages/admin/redirect-management";
import FeatureManagement from "@/pages/admin/feature-management";
import { PriceAlertsPage } from "@/pages/price-alerts";

import MaintenancePage from "./pages/maintenance";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from 'react';
import { WebSocketProvider } from "./contexts/websocket-context";
import { NotificationProvider } from "@/hooks/use-notifications";
import PushNotificationPrompt from "@/components/PushNotificationPrompt";
import { useNotificationPrompt } from "@/hooks/use-notification-prompt";
import CreatorDetailPage from "@/pages/creator-detail";
import CollectionDetailPage from "@/pages/collection-detail";

// Authentication pages
import Register from "@/pages/auth/register";
import Login from "@/pages/auth/Login";
import ForgotPassword from "@/pages/auth/ForgotPassword";
import CreatorDashboard from "@/pages/creator-dashboard";
import NotificationsPage from "@/pages/notifications";
import NotificationsTestPage from "@/pages/notifications-test";
import NotificationSettings from "@/pages/NotificationSettings";
import MainLayout from "@/components/layout/main-layout";
import CreeksPage from "@/pages/creeks";
import CreekDetailsPage from "@/pages/creek-details-new";
import CatchesPage from "@/pages/catches";
import ForumPage from "@/pages/forum";
import UserTutorialsPage from "@/pages/user-tutorials";
import WeatherPage from "@/pages/weather";
import BassCoinsPage from "@/pages/bass-coins";
import LoginPage from "@/pages/login";
import FacebookIntegration from "@/pages/facebook-integration";
import TikTokIntegration from "@/pages/tiktok-integration";
import StrikeTime from "@/pages/StrikeTime";
import CMSPageView from "@/pages/cms-page";
import TestNotifications from "@/pages/test-notifications";

// Lure Encyclopedia Pages
import LuresPage from "@/pages/lures/index";
import LureDetailPage from "@/pages/lures/[id]";
import LureDetailSEOPage from "@/pages/lures/lure-detail";
import LureIdRedirect from "@/components/LureIdRedirect";

// Trip Tracking Pages
import TripsPage from "@/pages/trips";
import CreateTripPage from "@/pages/trip-create";
import TripDetailPage from "@/pages/trip-detail";
import TestLoginPage from "@/pages/test-login";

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
  const [location] = useLocation();
  const { user } = useUser();
  const { showPrompt, closePrompt, userId } = useNotificationPrompt();

  return (
    <>
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/auth-test" component={() => <PublicRoute component={AuthTestPage} />} />
      <Route path="/test-login" component={() => <PublicRoute component={TestLoginPage} />} />
      <Route path="/maintenance" component={MaintenancePage} />
      
      {/* Admin routes */}
      <Route
        path="/admin/final-test"
        component={() => (
          <ProtectedRoute
            component={FinalTest}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/test-auto-routes"
        component={() => (
          <ProtectedRoute
            component={TestAutoRoutes}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="create"
        component={() => (
          <ProtectedRoute
            component={TestGenerator}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin"
        component={() => (
          <ProtectedRoute
            component={AdminDashboardNew}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/dashboard"
        component={() => (
          <ProtectedRoute
            component={AdminDashboardNew}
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
      <Route
        path="/admin/site-settings"
        component={() => (
          <ProtectedRoute
            component={SiteSettings}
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
            component={AdminBassCoinsPage}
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
        path="/admin/creator-types"
        component={() => (
          <ProtectedRoute
            component={CreatorTypes}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/creator-levels"
        component={() => (
          <ProtectedRoute
            component={CreatorLevels}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/creator-import"
        component={() => (
          <ProtectedRoute
            component={CreatorImport}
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
        path="/admin/email"
        component={() => (
          <ProtectedRoute
            component={EmailPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/roadmap"
        component={() => (
          <ProtectedRoute
            component={RoadmapPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/features"
        component={() => (
          <ProtectedRoute
            component={FeatureManagement}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/tutorial-management"
        component={() => (
          <ProtectedRoute
            component={TutorialManagement}
            requireAdmin
            layout={AdminLayout}
          />
        )}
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
        path="/admin/lazy-load-manager"
        component={() => (
          <ProtectedRoute
            component={LazyLoadManager}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/pages"
        component={() => (
          <ProtectedRoute
            component={PagesIndex}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/pages/new"
        component={() => (
          <ProtectedRoute
            component={PagesNew}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/achievements"
        component={() => (
          <ProtectedRoute
            component={AchievementsPage}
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
        path="/admin/creek-baseline"
        component={() => (
          <ProtectedRoute
            component={CreekManagement}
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
            component={ThemeManagement}
            requireAdmin
            layout={AdminLayout}
          />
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
        path="/admin/verification-requests"
        component={() => (
          <ProtectedRoute
            component={VerificationRequests}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/testing-reports"
        component={() => (
          <ProtectedRoute
            component={TestingReports}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/redirects"
        component={() => (
          <ProtectedRoute
            component={RedirectManagement}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/feature-management"
        component={() => (
          <ProtectedRoute
            component={FeatureManagement}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />
      <Route
        path="/admin/database"
        component={() => (
          <ProtectedRoute
            component={DatabaseAdminPage}
            requireAdmin
            layout={AdminLayout}
          />
        )}
      />

      {/* Public routes */}
      <Route
        path="/simple-test"
        component={() => (
          <PublicRoute
            component={SimpleTest}
          />
        )}
      />
      <Route path="/" component={() => <PublicRoute component={Home} />} />
      <Route path="/add-cast" component={() => <PublicRoute component={AddCast} />} />
      <Route path="/casts" component={() => <PublicRoute component={CastsPage} />} />
      <Route path="/creators" component={() => <PublicRoute component={Creators} />} />
      <Route path="/creator/:id" component={() => <PublicRoute component={Creator} />} />
      <Route path="/profile" component={() => <ProtectedRoute component={Profile} />} />
      <Route path="/collections" component={() => <ProtectedRoute component={Collections} />} />
      <Route path="/creeks" component={() => <PublicRoute component={CreeksPage} />} />
      <Route path="/creek/:state/:name" component={() => <PublicRoute component={CreekDetailsPage} />} />
      <Route path="/creek/:id" component={() => <PublicRoute component={CreekDetailsPage} />} />
      
      {/* Lure Encyclopedia */}
      <Route path="/lure/:brand/:name" component={() => <PublicRoute component={LureDetailSEOPage} />} />
      <Route path="/lure/:species/:maker/:name" component={() => <PublicRoute component={LureDetailSEOPage} />} />
      <Route path="/lure/:brand/:name/:id" component={() => <PublicRoute component={LureDetailPage} />} />
      <Route path="/lures/:id" component={() => <PublicRoute component={LureIdRedirect} />} />
      <Route path="/lures" component={() => <PublicRoute component={LuresPage} />} />
      <Route path="/price-alerts" component={() => <ProtectedRoute component={PriceAlertsPage} />} />
      
      {/* Trip Tracking */}
      <Route path="/trips" component={() => <PublicRoute component={TripsPage} />} />
      <Route path="/trips/create" component={() => <ProtectedRoute component={CreateTripPage} />} />
      <Route path="/trips/:id" component={() => <PublicRoute component={TripDetailPage} />} />
      
      {/* Tournament routes */}
      <Route path="/tournaments" component={() => <PublicRoute component={TournamentsPage} />} />
      <Route path="/tournaments/create" component={() => <ProtectedRoute component={CreateTournamentPage} />} />
      <Route path="/tournaments/:id/edit" component={() => <ProtectedRoute component={EditTournamentPage} />} />
      <Route path="/tournaments/:id" component={() => <PublicRoute component={TournamentDetailPagePublic} />} />
      <Route path="/tournament/:id" component={() => <PublicRoute component={PublicTournamentPage} />} />
      <Route path="/tournament/:id/submit" component={() => <ProtectedRoute component={TournamentSubmitPage} />} />
      <Route path="/my-tournaments" component={() => <ProtectedRoute component={MyTournamentsPage} />} />
      
      <Route path="/creeks" component={() => <PublicRoute component={CreeksPage} />} />
      <Route path="/catches" component={() => <PublicRoute component={CatchesPage} />} />
      <Route path="/forum" component={() => <PublicRoute component={ForumPage} />} />
      <Route path="/tutorials" component={() => <PublicRoute component={UserTutorialsPage} />} />
      <Route path="/weather" component={() => <PublicRoute component={WeatherPage} />} />
      <Route path="/striketime" component={() => <ProtectedRoute component={StrikeTime} />} />
      <Route path="/bass-coins" component={() => <ProtectedRoute component={BassCoinsPage} />} />
      <Route path="/notifications" component={() => <ProtectedRoute component={NotificationsPage} />} />
      <Route path="/notification-settings" component={() => <ProtectedRoute component={NotificationSettings} />} />
      <Route path="/facebook-integration" component={() => <PublicRoute component={FacebookIntegration} layout={({ children }) => <>{children}</>} />} />
      <Route path="/tiktok-integration" component={() => <PublicRoute component={TikTokIntegration} layout={({ children }) => <>{children}</>} />} />
      
      {/* Authentication pages */}
      <Route path="/register" component={() => <PublicRoute component={Register} layout={({ children }) => <>{children}</>} />} />
      <Route path="/forgot-password" component={() => <PublicRoute component={ForgotPassword} layout={({ children }) => <>{children}</>} />} />
      
      {/* CMS Pages */}
      <Route path="/p/:slug" component={() => <PublicRoute component={CMSPageView} />} />
      <Route path="/test-notifications" component={() => <PublicRoute component={TestNotifications} />} />
      
      {/* 404 fallback */}
      <Route component={NotFound} />
    </Switch>
    {showPrompt && (
      <PushNotificationPrompt
        isOpen={showPrompt}
        onClose={closePrompt}
        userId={userId}
      />
    )}
    
    {/* Manual notification test button for debugging */}
    {user && window.location.search.includes('debug-notifications') && (
      <div style={{ position: 'fixed', top: '10px', right: '10px', zIndex: 9999 }}>
        <button
          onClick={() => {
            localStorage.removeItem('notification-prompt-shown');
            window.location.reload();
          }}
          style={{ 
            padding: '10px', 
            background: '#007bff', 
            color: 'white', 
            border: 'none', 
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Test Notifications
        </button>
      </div>
    )}
  </>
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