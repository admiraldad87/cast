import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCwIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCreekFavorites } from '@/hooks/use-creek-favorites';
import { useQueryClient } from '@tanstack/react-query';
import CreekCard from '@/components/creeks/creek-card';

// Define a simplified Creek type
type Creek = {
  id: number;
  name: string;
  usgsId: string;
  active: boolean;
  lastUpdated: string;
  baselineDepth?: number | null;
  baselineFlow?: number | null;
  currentDepth?: number | null;
  currentFlow?: number | null;
  county?: {
    id: number;
    countyName: string;
    stateName: string;
  } | null;
  metadata: any;
};

export default function FavoritedCreeks({ userId }: { userId: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: favorites, isLoading, refetch } = useCreekFavorites(userId);
  const [orderedFavorites, setOrderedFavorites] = useState<any[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Initialize ordered favorites when data loads
  useEffect(() => {
    if (favorites && favorites.length > 0) {
      setOrderedFavorites([...favorites]);
    }
  }, [favorites]);

  // Scroll functions with slower, smoother animation
  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      // Scroll one card width (280px) plus gap (16px) with slower animation
      scrollContainerRef.current.scrollBy({ 
        left: -(280 + 16), 
        behavior: 'smooth' 
      });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      // Scroll one card width (280px) plus gap (16px) with slower animation
      scrollContainerRef.current.scrollBy({ 
        left: (280 + 16), 
        behavior: 'smooth' 
      });
    }
  };

  // Helper function to get status color based on current vs baseline
  const getStatusColor = (current: number | null | undefined, baseline: number | null | undefined) => {
    if (current === null || current === undefined || baseline === null || baseline === undefined) {
      return 'bg-gray-300'; // No data
    }

    const percentDifference = ((current - baseline) / baseline) * 100;

    if (percentDifference > 30) return 'bg-red-500'; // High
    if (percentDifference < -30) return 'bg-yellow-500'; // Low
    return 'bg-green-500'; // Normal
  };

  // Helper function to extract latest measurements from metadata
  const getLatestMeasurements = (creek: Creek) => {
    const measurements = {
      depth: null as string | null,
      flow: null as string | null,
      time: null as string | null
    };

    if (!creek.metadata?.value?.timeSeries) return measurements;

    // Find the most recent gage height series using variable code (more reliable)
    const gageHeightSeries = creek.metadata.value.timeSeries
      .filter((series: any) => {
        if (series.variable?.variableCode?.[0]?.value === '00065') return true;
        return series.variable?.variableName?.toLowerCase().includes('gage height') || 
               series.variable?.variableDescription?.toLowerCase().includes('gage height');
      })
      .sort((a: any, b: any) => {
        const aTime = a.values?.[0]?.value?.[0]?.dateTime;
        const bTime = b.values?.[0]?.value?.[0]?.dateTime;
        return new Date(bTime).getTime() - new Date(aTime).getTime();
      })[0];

    // Find the most recent flow series using variable code (more reliable)
    const flowSeries = creek.metadata.value.timeSeries
      .filter((series: any) => {
        if (series.variable?.variableCode?.[0]?.value === '00060') return true;
        return series.variable?.variableName?.toLowerCase().includes('discharge') || 
               series.variable?.variableName?.toLowerCase().includes('flow');
      })
      .sort((a: any, b: any) => {
        const aTime = a.values?.[0]?.value?.[0]?.dateTime;
        const bTime = b.values?.[0]?.value?.[0]?.dateTime;
        return new Date(bTime).getTime() - new Date(aTime).getTime();
      })[0];

    // Process gage height data if available
    if (gageHeightSeries) {
      const values = gageHeightSeries.values?.[0]?.value || [];
      const rawValue = values.length > 0 ? values[0].value : null;
      const timeStamp = values.length > 0 ? values[0].dateTime : null;

      if (rawValue !== null) {
        const numValue = parseFloat(rawValue as string);
        if (!isNaN(numValue)) {
          measurements.depth = numValue.toFixed(1);
        }
      }

      if (timeStamp) {
        measurements.time = timeStamp;
      }
    }

    // Process flow data if available
    if (flowSeries) {
      const values = flowSeries.values?.[0]?.value || [];
      const rawValue = values.length > 0 ? values[0].value : null;
      const timeStamp = values.length > 0 ? values[0].dateTime : null;

      if (rawValue !== null) {
        const numValue = parseFloat(rawValue as string);
        if (!isNaN(numValue)) {
          measurements.flow = numValue.toFixed(1);
        }
      }

      // Only update time if we don't already have it from gage height
      if (timeStamp && !measurements.time) {
        measurements.time = timeStamp;
      }
    }

    return measurements;
  };

  // Loading state
  if (isLoading) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Favorited Creeks</h2>
        </div>
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin h-6 w-6 border-4 border-primary rounded-full border-t-transparent" />
        </div>
      </Card>
    );
  }

  // No favorited creeks state
  if (!favorites || favorites.length === 0) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Favorited Creeks</h2>
          <Button 
            size="sm" 
            variant="ghost"
            onClick={() => refetch()}
          >
            <RefreshCwIcon className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        </div>
        <div className="text-center p-4">
          <p className="text-muted-foreground">
            No favorited creeks yet. Add creeks to your favorites by clicking the heart icon on any creek.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Favorited Creeks</h2>
        <Button 
          size="sm" 
          variant="ghost"
          onClick={() => refetch()}
        >
          <RefreshCwIcon className="h-4 w-4 mr-1" />
          Refresh
        </Button>
      </div>

      <div className="relative">
        {/* Navigation buttons */}
        {orderedFavorites.length > 1 && (
          <>
            <Button 
              className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full p-0 bg-background/90 shadow-md border hover:bg-background hover:border-primary"
              onClick={scrollLeft}
              variant="ghost"
            >
              <ChevronLeftIcon className="h-5 w-5" />
            </Button>

            <Button 
              className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full p-0 bg-background/90 shadow-md border hover:bg-background hover:border-primary"
              onClick={scrollRight}
              variant="ghost"
            >
              <ChevronRightIcon className="h-5 w-5" />
            </Button>
          </>
        )}

        {/* Scrollable container with padding for navigation buttons */}
        <div 
          ref={scrollContainerRef}
          className="overflow-x-auto pb-4 hide-scrollbar scroll-smooth px-2"
          style={{ scrollBehavior: 'smooth', transition: 'all 0.5s ease' }}
        >
          <div className="flex gap-4 px-3" style={{ minWidth: "min-content" }}>
            {orderedFavorites.map((favorite: any) => {
              const creek = favorite.creek;
              const measurements = getLatestMeasurements(creek);

              return (
                <div key={favorite.id}>
                  <CreekCard 
                    creek={creek}
                    measurements={measurements}
                    favoriteId={favorite.id}
                  />
                  {/* Latest Measurements - Make depth prominent */}
                  <div className="text-xs space-y-2">
                    {(() => {
                      const measurements = getLatestMeasurements(favorite.creek);
                      return (
                        <>
                          {measurements.depth && (
                            <div className="bg-blue-50 dark:bg-blue-950/30 px-2 py-1 rounded border border-blue-200 dark:border-blue-800">
                              <div className="flex items-center justify-between">
                                <span className="text-blue-600 dark:text-blue-400 font-medium">Creek Depth:</span>
                                <span className="font-bold text-blue-700 dark:text-blue-300">{measurements.depth} ft</span>
                              </div>
                            </div>
                          )}
                          {measurements.flow && (
                            <div className="flex items-center justify-between text-muted-foreground">
                              <span>Flow:</span>
                              <span className="font-medium">{measurements.flow} cfs</span>
                            </div>
                          )}
                          {measurements.time && (
                            <div className="text-xs opacity-75">
                              Updated: {new Date(measurements.time).toLocaleString()}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}