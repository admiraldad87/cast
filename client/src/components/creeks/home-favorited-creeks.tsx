import { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { HeartIcon, ChevronRightIcon, ChevronLeftIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCreekFavorites } from '@/hooks/use-creek-favorites';
import { Link } from 'wouter';
import CreekCard from '@/components/creeks/creek-card';
import { createCreekUrl } from '@/utils/url-helpers';

type Creek = {
  id: number;
  name: string;
  usgsId: string;
  active: boolean;
  lastUpdated: string;
  baselineDepth?: number | null;
  baselineFlow?: number | null;
  metadata: any;
  county?: {
    id: number;
    countyName: string;
    stateName: string;
  } | null;
};

export default function HomeFavoritedCreeks({ userId }: { userId: number | null }) {
  const { toast } = useToast();
  // Convert null to undefined for the hook
  const userIdForHook = userId === null ? undefined : userId;
  // Use the alwaysLiveData parameter to ensure we always fetch the latest data from USGS
  const { data: favorites, isLoading } = useCreekFavorites(userIdForHook, true);
  const [topFavorites, setTopFavorites] = useState<any[]>([]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Helper function to extract latest measurements from metadata
  const getLatestMeasurements = (creek: Creek) => {
    const measurements = {
      depth: null as string | null,
      flow: null as string | null,
      time: null as string | null
    };
    
    if (!creek.metadata?.value?.timeSeries) return measurements;
    
    // Look for depth and flow values in the time series data
    creek.metadata.value.timeSeries.forEach((series: any) => {
      const variableName = series.variable?.variableName || '';
      const rawValue = series.values?.[0]?.value?.[0]?.value || null;
      const timeStamp = series.values?.[0]?.value?.[0]?.dateTime || null;
      
      // Format the raw value to ensure consistency with chart display
      let formattedValue = null;
      if (rawValue !== null) {
        const numValue = parseFloat(rawValue as string);
        if (!isNaN(numValue)) {
          formattedValue = numValue.toFixed(1);
        }
      }
      
      if (variableName.toLowerCase().includes('gage height') || variableName.toLowerCase().includes('depth')) {
        measurements.depth = formattedValue;
      } else if (variableName.toLowerCase().includes('discharge') || variableName.toLowerCase().includes('flow')) {
        measurements.flow = formattedValue;
      }
      
      if (timeStamp && !measurements.time) {
        measurements.time = timeStamp;
      }
    });
    
    return measurements;
  };

  // Set the top 5 favorited creeks when data loads
  useEffect(() => {
    if (favorites && favorites.length > 0) {
      setTopFavorites(favorites.slice(0, 5));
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

  // Loading state
  if (isLoading) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Your Favorited Creeks</h2>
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
          <h2 className="text-xl font-semibold">Your Favorited Creeks</h2>
          <Link href="/creeks">
            <Button size="sm" variant="outline">
              Browse Creeks
            </Button>
          </Link>
        </div>
        <div className="text-center p-4">
          <p className="text-muted-foreground">
            No favorited creeks yet. Add creeks to your favorites on the Creeks page.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Your Favorited Creeks</h2>
        <Link href="/creeks">
          <Button size="sm" variant="outline">
            See All
            <ChevronRightIcon className="h-4 w-4 ml-1" />
          </Button>
        </Link>
      </div>
      
      <div className="relative">
        {/* Navigation buttons */}
        {topFavorites.length > 1 && (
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
            {topFavorites.map((favorite: any) => {
              const creek = favorite.creek;
              const measurements = getLatestMeasurements(creek);
              
              return (
                <CreekCard 
                  key={favorite.id}
                  creek={creek}
                  measurements={measurements}
                  favoriteId={favorite.id}
                />
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}