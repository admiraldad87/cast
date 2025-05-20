import React, { ReactNode } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';

interface AdminPageLoaderProps {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  children: ReactNode;
  fallbackComponent?: ReactNode;
  loadingMessage?: string;
  errorTitle?: string;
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
}) => {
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