import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface CreekLoadingProps {
  message?: string;
}

export const CreekLoading: React.FC<CreekLoadingProps> = ({ 
  message = "Loading creek data" 
}) => {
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
};

export default CreekLoading;