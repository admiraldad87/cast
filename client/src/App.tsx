import { Route, Switch } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from './components/ui/toaster';
import { AuthProvider } from './contexts/auth-context'; //Import updated
import { ThemeProvider } from './contexts/theme-context';
import MaintenanceCheck from './components/maintenance-check';
import DebugPage from './pages/debug';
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
              <Route path="/debug" component={DebugPage} />
              {/* Add other routes here */}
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