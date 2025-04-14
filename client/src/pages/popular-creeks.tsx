import React from 'react';
import { usePopularCreeks } from '@/hooks/use-popular-creeks';
import CreekCard from '@/components/creeks/creek-card';
import { Button } from '@/components/ui/button';
import { RefreshCwIcon } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Separator } from '@/components/ui/separator';
import { createCreekUrl } from '@/utils/url-helpers';

// Simple spinner component (since there's no existing one)
const Spinner = ({ size = 'md', className = '' }: { size?: 'sm' | 'md' | 'lg', className?: string }) => {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-6 w-6 border-2',
    lg: 'h-10 w-10 border-3',
  };

  return (
    <div
      className={`animate-spin rounded-full border-solid border-primary border-t-transparent ${sizeClasses[size]} ${className}`}
    />
  );
};

export default function PopularCreeksPage() {
  const { data: popularCreeks, isLoading, isError, error } = usePopularCreeks(25);
  const queryClient = useQueryClient();

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/creek-favorites/popular'] });
  };

  return (
    <div className="container py-6 max-w-7xl space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Popular Creeks</h1>
          <p className="text-muted-foreground mt-1">
            The most favorited creeks by our community
          </p>
        </div>
        
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleRefresh}
          disabled={isLoading}
        >
          <RefreshCwIcon className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>
      
      <Separator />
      
      {isLoading ? (
        <div className="flex justify-center items-center min-h-[300px]">
          <Spinner size="lg" />
        </div>
      ) : isError ? (
        <div className="bg-destructive/10 p-4 rounded-lg text-center">
          <p className="text-destructive font-medium">Error loading popular creeks</p>
          <p className="text-destructive/80 text-sm mt-1">{error instanceof Error ? error.message : 'An unknown error occurred'}</p>
          <Button 
            variant="outline" 
            size="sm" 
            className="mt-4"
            onClick={handleRefresh}
          >
            Try Again
          </Button>
        </div>
      ) : popularCreeks && popularCreeks.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {popularCreeks.map((item) => {
            const creek = item.creek;
            
            // Extract flow and depth measurements if available
            const measurements = { depth: null, flow: null, time: null };
            
            // Look for depth and flow values in the time series data if available
            // Check for metadata with proper type handling
            if (creek.metadata && typeof creek.metadata === 'object' && 
                'value' in creek.metadata && creek.metadata.value && 
                typeof creek.metadata.value === 'object' && 
                'timeSeries' in creek.metadata.value && 
                Array.isArray(creek.metadata.value.timeSeries)) {
              
              creek.metadata.value.timeSeries.forEach((series: any) => {
                const variableName = series.variable?.variableName || '';
                const latestValue = series.values?.[0]?.value?.[0]?.value || null;
                const timeStamp = series.values?.[0]?.value?.[0]?.dateTime || null;
                
                if (variableName.toLowerCase().includes('gage height') || variableName.toLowerCase().includes('depth')) {
                  measurements.depth = latestValue;
                } else if (variableName.toLowerCase().includes('discharge') || variableName.toLowerCase().includes('flow')) {
                  measurements.flow = latestValue;
                }
                
                if (timeStamp && !measurements.time) {
                  measurements.time = timeStamp;
                }
              });
            }
            
            // Convert creek data to match CreekCard props type
            const formattedCreek = {
              id: creek.id,
              name: creek.name,
              usgsId: creek.usgsId || '',
              active: creek.active === null ? false : creek.active,
              lastUpdated: creek.lastUpdated || new Date().toISOString(),
              baselineDepth: creek.baselineDepth,
              baselineFlow: creek.baselineFlow,
              metadata: creek.metadata || {},
              county: creek.county
            };
            
            return (
              <div key={creek.id} className="relative">
                <div className="absolute -top-1 -right-1 z-10 bg-primary text-white rounded-full px-2 py-1 text-xs font-medium">
                  {item.favoriteCount} {item.favoriteCount === 1 ? 'favorite' : 'favorites'}
                </div>
                <CreekCard 
                  creek={formattedCreek}
                  measurements={measurements}
                  className="w-full h-full"
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-12 border rounded-lg bg-background">
          <h3 className="text-xl font-semibold mb-2">No Favorited Creeks Yet</h3>
          <p className="text-muted-foreground max-w-md mx-auto">
            Be the first to favorite a creek! Explore our creeks and start building your collection.
          </p>
        </div>
      )}
    </div>
  );
}