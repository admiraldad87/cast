import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ExternalLinkIcon, ChevronRightIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Link } from 'wouter';
import CreekWeatherIcon from '@/components/creeks/creek-weather-icon';
import { usePopularCreeks } from '@/hooks/use-popular-creeks';

export default function PopularCreeks() {
  const { data: popularCreeks, isLoading } = usePopularCreeks(3);

  // Loading state
  if (isLoading) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Popular Creeks</h2>
        </div>
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin h-6 w-6 border-4 border-primary rounded-full border-t-transparent" />
        </div>
      </Card>
    );
  }

  // No popular creeks state
  if (!popularCreeks || popularCreeks.length === 0) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Popular Creeks</h2>
          <Link href="/creeks">
            <Button size="sm" variant="outline">
              Browse Creeks
            </Button>
          </Link>
        </div>
        <div className="text-center p-4">
          <p className="text-muted-foreground">
            No popular creeks found. Be the first to favorite a creek!
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Popular Creeks</h2>
        <Link href="/creeks">
          <Button size="sm" variant="outline">
            See All
            <ChevronRightIcon className="h-4 w-4 ml-1" />
          </Button>
        </Link>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {popularCreeks.map((item) => {
          const creek = item.creek;
          
          return (
            <div
              key={creek.id}
              className="bg-card border rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow duration-200 flex flex-col h-full"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex-grow">
                  <h3 className="font-semibold truncate">{creek.name}</h3>
                  <div className="text-xs text-muted-foreground">
                    {creek.county ? `${creek.county.countyName}, ${creek.county.stateName}` : 'Unknown location'}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    <span className="font-medium">{item.favoriteCount}</span> {item.favoriteCount === 1 ? 'user' : 'users'} favorited this creek
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <CreekWeatherIcon 
                    metadata={creek.metadata} 
                    baselineDepth={creek.baselineDepth ? parseFloat(creek.baselineDepth) : null}
                    baselineFlow={creek.baselineFlow ? parseFloat(creek.baselineFlow) : null}
                  />
                  
                  <Badge variant={creek.active ? "default" : "secondary"}>
                    {creek.active ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
              
              <div className="flex justify-between items-center mt-auto pt-2 border-t">
                <span className="text-xs text-muted-foreground">
                  Last Updated: {creek.lastUpdated ? new Date(creek.lastUpdated).toLocaleString() : 'Unknown'}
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
        })}
      </div>
    </Card>
  );
}