import React from 'react';
import { Switch, Route, Redirect, useLocation } from 'wouter';
import Dashboard from './dashboard';
import MerchandisePage from './merchandise';
import UsersManagementPage from './users';
import CreatorsManagementPage from './creators';
import FeaturedCastsPage from './featured-casts-simple';
import AdminPageLoader from '@/components/admin/AdminPageLoader';
import { useAuth } from '@/hooks/use-auth';
import { Helmet } from 'react-helmet-async';

/**
 * Main Router component for the new admin dashboard
 * 
 * This handles routing for the new admin interface using standard routes
 * and ensures that only authenticated admin users can access these pages
 */
const AdminDashboardRouter: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [location] = useLocation();
  
  // Check if the current URL is in our admin new path format
  const isNewAdminRoute = location.startsWith('/admin/new');
  
  // If not a new admin route, don't render anything
  if (!isNewAdminRoute) {
    return null;
  }
  
  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
      </div>
    );
  }
  
  // Redirect non-admin users to home page
  if (!user?.isAdmin) {
    return (
      <>
        <Helmet>
          <title>Access Denied | Admin</title>
        </Helmet>
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 p-4 bg-background">
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            className="h-16 w-16 text-destructive stroke-2"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <h1 className="text-2xl font-bold">Access Denied</h1>
          <p className="text-muted-foreground text-center max-w-md">
            You do not have permission to access the admin area. Please contact an administrator if you believe this is an error.
          </p>
          <a href="/" className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
            Return to Home
          </a>
        </div>
      </>
    );
  }
  
  // Define the base path for our new admin routes
  const basePath = '/admin/new';
  
  return (
    <AdminPageLoader
      isLoading={false}
      isError={false}
      error={null}
    >
      <div className="min-h-screen">
        <Switch>
          <Route path={`${basePath}/dashboard`} component={Dashboard} />
          <Route path={`${basePath}/merchandise`} component={MerchandisePage} />
          <Route path={`${basePath}/users`} component={UsersManagementPage} />
          <Route path={`${basePath}/creators`} component={CreatorsManagementPage} />
          <Route path={`${basePath}/featured-casts`} component={FeaturedCastsPage} />
          
          {/* Add more routes as they become available */}
          
          {/* Default - redirect to dashboard */}
          <Route path={basePath}>
            <Redirect to={`${basePath}/dashboard`} />
          </Route>
        </Switch>
      </div>
    </AdminPageLoader>
  );
};

export default AdminDashboardRouter;