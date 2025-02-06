import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient, getQueryFn } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import Landing from "@/pages/landing";
import Main from "@/pages/main";
import NotFound from "@/pages/not-found";
import AdminPage from "@/pages/admin";
import { useQuery } from "@tanstack/react-query";

function AuthenticatedRoute({ component: Component }: { component: React.ComponentType }) {
  const [location, setLocation] = useLocation();

  // We'll use react-query to check the auth status
  const { data: user, isLoading } = useQuery({
    queryKey: ['/api/auth/me'],
    queryFn: getQueryFn({ on401: 'returnNull' })
  });

  if (isLoading) return null;

  // If user is authenticated and trying to access landing, redirect to main
  if (user && location === '/') {
    setLocation('/main');
    return null;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <AuthenticatedRoute component={Landing} />} />
      <Route path="/main" component={Main} />
      <Route path="/main/admin" component={AdminPage} />
      <Route path="/main/admin/users" component={AdminPage} />
      <Route path="/main/admin/casts" component={AdminPage} />
      <Route path="/main/admin/creators" component={AdminPage} />
      <Route path="/main/admin/creeks" component={AdminPage} />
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