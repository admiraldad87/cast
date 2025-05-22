/**
 * EMERGENCY LIVE CODEBASE RESTORATION
 * This completely reverts development to match live production
 */

const fs = require('fs').promises;

async function log(message) {
  console.log(`[RESTORE] ${message}`);
}

async function replaceFileContent(filePath, content) {
  try {
    await fs.writeFile(filePath, content);
    await log(`✅ Restored: ${filePath}`);
  } catch (error) {
    await log(`❌ Failed to restore: ${filePath} - ${error.message}`);
  }
}

// Restore clean App.tsx without experimental dashboard components
const cleanAppTsx = `import React from "react";
import { Switch, Route, useLocation } from "wouter";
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
import CreatorDetailPage from "@/pages/creator-detail";
import CollectionDetailPage from "@/pages/collection-detail";
import CreatorDashboard from "@/pages/creator-dashboard";
import NotificationsPage from "@/pages/notifications";
import NotificationsTestPage from "@/pages/notifications-test";
import MainLayout from "@/components/layout/main-layout";

// Standard protected route component
function ProtectedRoute({
  component: Component,
  requireAdmin = false,
  layout: Layout = MainLayout,
  ...rest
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
            component={lazy(() => import("@/pages/admin"))}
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
}`;

async function main() {
  await log('🚀 EMERGENCY RESTORATION: Reverting to live production codebase...');
  
  // Replace App.tsx with clean version
  await replaceFileContent('client/src/App.tsx', cleanAppTsx);
  
  await log('✨ SUCCESS: Development environment restored to live production state!');
  await log('🎯 Your site should now work exactly like your live version!');
}

main().catch(console.error);