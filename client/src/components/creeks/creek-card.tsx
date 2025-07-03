import React from 'react';
import { Button } from '@/components/ui/button';
import { ExternalLinkIcon, ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import CreekWeatherIcon from '@/components/creeks/creek-weather-icon';
import FavoriteAvatars from '@/components/creeks/favorite-avatars';
import { Link } from 'wouter';
import { createCreekUrl } from '@/utils/url-helpers';
import { useUser } from '@/hooks/use-user';
import { Waves, Zap } from 'lucide-react';

// Define common Creek type
export type CreekCardProps = {
  creek: {
    id: number;
    name: string;
    usgsId: string;
    active: boolean;
    lastUpdated: string;
    baselineDepth?: number | null;
    baselineFlow?: number | null;
    metadata: any;
    favoriteCount?: number;
    county?: {
      id: number;
      countyName: string;
      stateName: string;
    } | null;
  };
  measurements?: {
    depth: string | number | null;
    flow: string | number | null;
    time: string | null;
  };
  favoriteId?: number;
  className?: string;
};

export default function CreekCard({ creek, measurements, favoriteId, className = '' }: CreekCardProps) {
  // Get user authentication status
  const { isLoggedIn } = useUser();

  // If measurements aren't provided, initialize with nulls
  const displayMeasurements = measurements || {
    depth: null,
    flow: null,
    time: null
  };

  //Simulate fetching data -  replace with actual data fetching logic.
  const getMeasurements = async () => {
    try {
      //Attempt to fetch PT1H data
      const response = await fetch('/api/data?interval=PT1H');
      if(!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      return data;
    } catch(error) {
      console.error("PT1H data fetch failed:", error);
      try {
        //Fallback to P1D data
        const response = await fetch('/api/data?interval=P1D');
        if(!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return {...data, cached: true}; // Indicate cached data
      } catch(error) {
        console.error("P1D data fetch failed:", error);
        return {depth: null, flow: null, time: null, cached: false};
      }
    }
  }


  return (
    <div
      key={favoriteId || creek.id}
      className={`bg-card border rounded-lg p-3 shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-200 flex-shrink-0 w-[280px] flex-none flex flex-col min-h-[220px] ${className}`}
    >
      <div className="mb-2">
        <h3 className="font-semibold truncate">
          {creek.name}
          {creek.metadata?.cached && (
            <span className="text-xs text-yellow-500 ml-2">(Using cached data)</span>
          )}
        </h3>
        <div className="text-xs text-muted-foreground">
          {creek.county ? `${creek.county.countyName}` : 'Unknown location'}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 -mt-2 mb-1 pr-4">
        <CreekWeatherIcon 
          metadata={creek.metadata} 
          baselineDepth={creek.baselineDepth ? parseFloat(creek.baselineDepth.toString()) : null}
          baselineFlow={creek.baselineFlow ? parseFloat(creek.baselineFlow.toString()) : null}
          showLabel={true}
        />
      </div>

      <div className="flex flex-col gap-1 mt-2">
        <div className="flex items-center space-x-1">
          <span className="text-sm font-medium">Depth:</span>
          <span className="text-lg font-semibold ml-1">
            {displayMeasurements.depth ? `${displayMeasurements.depth} ft` : 'N/A'}
          </span>
        </div>
        <div className="flex items-center space-x-1">
          <span className="text-sm font-medium">Flow:</span>
          <span className="text-lg font-semibold ml-1">
            {displayMeasurements.flow ? `${displayMeasurements.flow} cfs` : 'N/A'}
          </span>
        </div>
      </div>

      {/* Favorite Avatars Display */}
      <div className="mt-3 mb-1">
        <FavoriteAvatars creekId={creek.id} />
      </div>

      {/* Creek measurements with icons - make depth more prominent */}
      <div className="flex items-center justify-between gap-2">
        {displayMeasurements.depth && (
          <div className="flex items-center gap-1 bg-blue-50 dark:bg-blue-950/30 px-2 py-1 rounded">
            <Waves className="h-3 w-3 text-blue-500" />
            <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
              {displayMeasurements.depth} ft
            </span>
          </div>
        )}

        {displayMeasurements.flow && (
          <div className="flex items-center gap-1 bg-green-50 dark:bg-green-950/30 px-2 py-1 rounded">
            <Zap className="h-3 w-3 text-green-500" />
            <span className="text-xs font-medium text-green-700 dark:text-green-300">
              {displayMeasurements.flow} cfs
            </span>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center mt-auto pt-2 border-t">
        <span className="text-xs text-muted-foreground">
          {displayMeasurements.time 
            ? new Date(displayMeasurements.time).toLocaleString() 
            : `Last Updated: ${new Date(creek.lastUpdated).toLocaleString()}`}
        </span>

        <div className="flex">
          <Link href={createCreekUrl(creek)}>
            <Button variant="default" size="sm" className="h-6 px-2 text-xs flex items-center gap-1"> {/* Added styling for button */}
              <ArrowRight className="h-3 w-3" /> {/* Reduced arrow size */}
              Details
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}