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
      className={`bg-card border rounded-lg p-5 shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-200 flex-shrink-0 w-[300px] flex-none flex flex-col min-h-[240px] ${className}`}
    >
      {/* Header Section */}
      <div className="mb-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-lg leading-tight flex-1">
            {creek.name}
            {creek.metadata?.cached && (
              <span className="text-xs text-yellow-500 ml-2">(Using cached data)</span>
            )}
          </h3>
          <CreekWeatherIcon 
            metadata={creek.metadata} 
            baselineDepth={creek.baselineDepth ? parseFloat(creek.baselineDepth.toString()) : null}
            baselineFlow={creek.baselineFlow ? parseFloat(creek.baselineFlow.toString()) : null}
            showLabel={false}
            className="h-5 w-5 flex-shrink-0"
          />
        </div>
        <div className="text-sm text-muted-foreground">
          {creek.county ? `${creek.county.countyName}, ${creek.county.stateName}` : 'Unknown location'}
        </div>
      </div>

      {/* Prominent Flow and Depth Display */}
      <div className="mb-4 space-y-3 flex-1">
        {displayMeasurements.depth && (
          <div className="bg-blue-50 dark:bg-blue-950/30 px-4 py-3 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Waves className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium text-blue-600 dark:text-blue-400">Creek Depth</span>
              </div>
              <span className="text-xl font-bold text-blue-700 dark:text-blue-300">
                {displayMeasurements.depth} ft
              </span>
            </div>
          </div>
        )}

        {displayMeasurements.flow && (
          <div className="bg-green-50 dark:bg-green-950/30 px-4 py-3 rounded-lg border border-green-200 dark:border-green-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-green-500" />
                <span className="text-sm font-medium text-green-600 dark:text-green-400">Flow Rate</span>
              </div>
              <span className="text-xl font-bold text-green-700 dark:text-green-300">
                {displayMeasurements.flow} cfs
              </span>
            </div>
          </div>
        )}

        {!displayMeasurements.depth && !displayMeasurements.flow && (
          <div className="bg-gray-50 dark:bg-gray-950/30 px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-800">
            <div className="text-center text-gray-500 dark:text-gray-400">
              <span className="text-sm">No current data available</span>
            </div>
          </div>
        )}
      </div>

      {/* Favorite Avatars */}
      <div className="mb-4">
        <FavoriteAvatars creekId={creek.id} />
      </div>

      {/* Footer with timestamp and details button */}
      <div className="flex justify-between items-center pt-3 border-t border-border/50">
        <span className="text-xs text-muted-foreground flex-1 mr-2">
          {displayMeasurements.time 
            ? `Updated: ${new Date(displayMeasurements.time).toLocaleString()}` 
            : `Last Updated: ${new Date(creek.lastUpdated).toLocaleString()}`}
        </span>

        <Link href={createCreekUrl(creek)}>
          <Button variant="default" size="sm" className="h-8 px-3 text-xs flex items-center gap-1.5">
            <ArrowRight className="h-3 w-3" />
            Details
          </Button>
        </Link>
      </div>
    </div>
  );
}