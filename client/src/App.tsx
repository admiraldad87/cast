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
import EditCreator from "@/pages/edit-creator";
import MainLayout from "@/components/layout/main-layout";
import { useUser } from "@/hooks/use-user";

function Router() {
  const { user, isLoading } = useUser();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <MainLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/creators" component={Creators} />
        <Route path="/add-cast" component={AddCast} />
        <Route path="/creator/:id" component={Creator} />
        <Route path="/profile" component={Profile} />
        <Route path="/edit-creator" component={EditCreator} />
        <Route component={NotFound} />
      </Switch>
    </MainLayout>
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