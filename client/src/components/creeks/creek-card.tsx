import React from 'react';
import { Button } from '@/components/ui/button';
import { ExternalLinkIcon, GripVerticalIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import CreekWeatherIcon from '@/components/creeks/creek-weather-icon';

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
    county?: {
      id: number;
      countyName: string;
      stateName: string;
    } | null;
  };
  measurements?: {
    depth: string | null;
    flow: string | null;
    time: string | null;
  };
  favoriteId?: number;
  className?: string;
  isDraggable?: boolean;
};

export default function CreekCard({ creek, measurements, favoriteId, className = '', isDraggable = false }: CreekCardProps) {
  // If measurements aren't provided, initialize with nulls
  const displayMeasurements = measurements || {
    depth: null,
    flow: null,
    time: null
  };

  return (
    <div
      key={favoriteId || creek.id}
      className={`bg-card border rounded-lg p-3 shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-200 flex-shrink-0 w-[280px] flex-none flex flex-col min-h-[220px] ${className} ${isDraggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
    >
      <div className="mb-2 flex items-center gap-2">
        {isDraggable && (
          <div className="text-muted-foreground mt-1">
            <GripVerticalIcon className="h-5 w-5" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold truncate">{creek.name}</h3>
          <div className="text-xs text-muted-foreground">
            {creek.county ? `${creek.county.countyName}, ${creek.county.stateName}` : 'Unknown location'}
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-3 mb-3">
        <CreekWeatherIcon 
          metadata={creek.metadata} 
          baselineDepth={creek.baselineDepth ? parseFloat(creek.baselineDepth.toString()) : null}
          baselineFlow={creek.baselineFlow ? parseFloat(creek.baselineFlow.toString()) : null}
          showLabel={true}
        />
        
        <Badge variant={creek.active ? "default" : "secondary"}>
          {creek.active ? "Active" : "Inactive"}
        </Badge>
      </div>
      
      <div className="grid grid-cols-2 gap-2 mt-2">
        <div className="flex items-center space-x-1">
          <span className="text-xs font-medium">Depth:</span>
          <span className="text-xs">{displayMeasurements.depth || 'N/A'}</span>
        </div>
        
        <div className="flex items-center space-x-1">
          <span className="text-xs font-medium">Flow:</span>
          <span className="text-xs">{displayMeasurements.flow || 'N/A'}</span>
        </div>
      </div>
      
      <div className="flex justify-between items-center mt-auto pt-2 border-t">
        <span className="text-xs text-muted-foreground">
          {displayMeasurements.time 
            ? new Date(displayMeasurements.time).toLocaleString() 
            : `Last Updated: ${new Date(creek.lastUpdated).toLocaleString()}`}
        </span>
        
        <Button
          variant="ghost" 
          size="sm"
          className="h-6 w-6 p-0"
          onClick={() => window.open(`https://waterdata.usgs.gov/monitoring-location/${creek.usgsId}`, '_blank')}
        >
          <ExternalLinkIcon className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}