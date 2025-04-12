import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { HeartIcon, ExternalLinkIcon, ChevronRightIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useCreekFavorites } from '@/hooks/use-creek-favorites';
import { Link } from 'wouter';
import CreekWeatherIcon from '@/components/creeks/creek-weather-icon';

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
  const { data: favorites, isLoading } = useCreekFavorites(userIdForHook);
  const [topFavorites, setTopFavorites] = useState<any[]>([]);

  // Set the top 3 favorited creeks when data loads
  useEffect(() => {
    if (favorites && favorites.length > 0) {
      setTopFavorites(favorites.slice(0, 3));
    }
  }, [favorites]);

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
        <div className="overflow-x-auto pb-4 hide-scrollbar">
          <div className="flex gap-4" style={{ minWidth: "min-content" }}>
            {topFavorites.map((favorite: any) => {
              const creek = favorite.creek;
              
              return (
                <div
                  key={favorite.id}
                  className="bg-card border rounded-lg p-3 shadow-sm hover:shadow-md hover:border-primary/50 transition-all duration-200 flex-shrink-0 w-[280px] sm:w-[280px] lg:w-[280px] flex-none flex flex-col min-h-[180px]"
                >
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-grow">
                      <h3 className="font-semibold truncate">{creek.name}</h3>
                      <div className="text-xs text-muted-foreground">
                        {creek.county ? `${creek.county.countyName}, ${creek.county.stateName}` : 'Unknown location'}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <CreekWeatherIcon 
                        metadata={creek.metadata} 
                        baselineDepth={creek.baselineDepth ? parseFloat(creek.baselineDepth) : null}
                        baselineFlow={creek.baselineFlow ? parseFloat(creek.baselineFlow) : null}
                        showLabel={true}
                      />
                      
                      <Badge variant={creek.active ? "default" : "secondary"}>
                        {creek.active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center mt-auto pt-2 border-t">
                    <span className="text-xs text-muted-foreground">
                      Last Updated: {new Date(creek.lastUpdated).toLocaleString()}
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
        </div>
      </div>
    </Card>
  );
}