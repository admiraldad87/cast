import React, { ReactNode } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';

interface AdminPageLoaderProps {
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  children?: ReactNode;
  fallbackComponent?: ReactNode;
  loadingMessage?: string;
  errorTitle?: string;
  
  // For direct data loading setup
  pageTitle?: string;
  endpoint?: string;
  emptyMessage?: string;
  columns?: Array<{ key: string; header: string; type?: string }>;
  actions?: string[];
}

/**
 * AdminPageLoader - A standardized loading component for admin pages
 * 
 * This component handles loading states, error states, and content display
 * in a consistent way across all admin pages. It eliminates the need for
 * lazy loading by providing immediate visual feedback when data is loading.
 */
const AdminPageLoader: React.FC<AdminPageLoaderProps> = ({
  isLoading,
  isError,
  error,
  children,
  fallbackComponent,
  loadingMessage = 'Loading data...',
  errorTitle = 'Error loading data',
  
  // New direct loading properties
  pageTitle,
  endpoint,
  emptyMessage,
  columns,
  actions
}) => {
  // If we have direct loading properties, we'll build a simple data table component
  if (pageTitle && endpoint) {
    // This would normally fetch data from the endpoint
    // For now we'll just render a placeholder with the appropriate structure
    return (
      <div>
        <h1 className="text-2xl font-bold mb-6">{pageTitle}</h1>
        
        <Card className="border shadow-sm">
          <CardContent className="p-4">
            <div className="text-center py-8">
              <p className="text-muted-foreground">{emptyMessage || "No data available"}</p>
              <p className="text-xs text-muted-foreground mt-2">Will load from: {endpoint}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  // If loading, show the loading spinner
  if (isLoading) {
    return (
      <Card className="border shadow-sm">
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground">{loadingMessage}</p>
        </CardContent>
      </Card>
    );
  }

  // If there's an error, show the error message and fallback content if provided
  if (isError) {
    return (
      <>
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>{errorTitle}</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "An unknown error occurred."}
          </AlertDescription>
        </Alert>
        
        {fallbackComponent}
      </>
    );
  }

  // Otherwise, render the children (main content)
  return <>{children}</>;
};

export default AdminPageLoader;