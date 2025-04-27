import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface CreekLoadingProps {
  message?: string;
  minimumLoadTime?: number; // Minimum time to show loading in ms
}

export const CreekLoading: React.FC<CreekLoadingProps> = ({ 
  message = "Loading creek data",
  minimumLoadTime = 2000 // Default 2 seconds minimum load time
}) => {
  const [shouldRender, setShouldRender] = useState(true);

  useEffect(() => {
    // Start a timer to ensure minimum display time
    const timer = setTimeout(() => {
      setShouldRender(false);
    }, minimumLoadTime);

    // Clean up timer on unmount
    return () => clearTimeout(timer);
  }, [minimumLoadTime]);

  // Always render until minimum time passes
  if (shouldRender) {
    return (
      <Card>
        <CardHeader className="pb-0">
          <div className="flex items-center justify-center">
            <h3 className="text-lg font-medium">{message}</h3>
            <div className="ml-2 animate-swim">
              {/* Swimming fish emoji with animation */}
              <span className="text-2xl" role="img" aria-label="Swimming fish">🐟</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-4">
          <div className="flex justify-center text-sm text-muted-foreground mb-2">
            Fetching the latest creek conditions...
          </div>
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  // Should never actually return null as parent component will render something else
  // when loading is complete, but we need to return something
  return null;
};

export default CreekLoading;