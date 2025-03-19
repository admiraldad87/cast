import { Route, Switch } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from './components/ui/toaster';
import { AuthProvider } from './contexts/auth-context'; //Import updated
import { ThemeProvider } from './hooks/use-theme';
import MaintenanceCheck from './components/maintenance-check';
import MainLayout from './components/layout/main-layout';
import Home from './pages/home';
import DebugPage from './pages/debug';
import MaintenanceTestPage from './pages/maintenance-test';
import AuthPage from './pages/auth-page';
import AdminPage from './pages/admin/index';
import AdminSiteSettings from './pages/admin/site-settings';
// Import other page components as needed

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <MaintenanceCheck>
            <Switch>
              <Route path="/login" component={AuthPage} />
              <Route path="/debug" component={DebugPage} />
              <Route path="/maintenance-test" component={MaintenanceTestPage} />
              {/* Admin routes */}
              <Route path="/admin" component={AdminPage} />
              <Route path="/admin/site-settings" component={AdminSiteSettings} />
              {/* Main routes */}
              <Route path="/">
                <MainLayout>
                  <Home />
                </MainLayout>
              </Route>
              {/* Catch-all route for 404 */}
              <Route>
                <div className="flex min-h-screen items-center justify-center">
                  <h1 className="text-4xl font-bold">Page Not Found</h1>
                </div>
              </Route>
            </Switch>
          </MaintenanceCheck>
          <Toaster />
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}