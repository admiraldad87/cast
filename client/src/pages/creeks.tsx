import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SimplePagination } from '@/components/ui/pagination';
import { HeartIcon, ChevronRightIcon, ExternalLinkIcon, AlertTriangle, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCreeks, useRefreshCreekData } from '@/hooks/use-creeks';
import { useCreekSearch, useCounties } from '@/hooks/use-creek-search';
import { useCreekFavorite, useToggleFavorite, useBatchCreekFavorites, useCreekFavorites } from '@/hooks/use-creek-favorites';
// Pooled weather alerts instead of per-creek API calls
import { Link } from 'wouter';
import { Badge } from '@/components/ui/badge';
import FavoritedCreeks from '@/components/creeks/favorited-creeks';
import CreekWeatherIcon from '@/components/creeks/creek-weather-icon';
import { createCreekUrl } from '@/utils/url-helpers';

// Context to provide batch favorites data to all CreekCard components
import { createContext, useContext } from 'react';

// Create a context for favorite status
type FavoriteStatusContext = {
  favorites: Record<number, { creekId: number, isFavorite: boolean, favoriteId: number | null }> | null;
  isLoading: boolean;
};

const FavoriteStatusContext = createContext<FavoriteStatusContext>({
  favorites: null,
  isLoading: false
});

export default function CreeksPage() {
  const { toast } = useToast();

  // Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedState, setSelectedState] = useState<string | undefined>(undefined);
  const [selectedCounty, setSelectedCounty] = useState<number | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  // Debounce search query to avoid excessive API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 1000); // 1000ms debounce time

    return () => {
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // User information (would normally come from an auth context)
  const userId = 4; // This should come from your auth context

  // Data fetching
  const { data: countiesData } = useCounties(selectedState);
  console.log('Counties data:', countiesData);
  console.log('Selected state:', selectedState);
  const counties = countiesData?.counties || [];

  // Always use these hardcoded state options
  const stateOptions = [
    { code: 'OH', name: 'Ohio' },
    { code: 'IN', name: 'Indiana' },
    { code: 'KY', name: 'Kentucky' },
    { code: 'TN', name: 'Tennessee' },
    { code: 'PA', name: 'Pennsylvania' }
  ];

  const { data: searchResults, isLoading: searchLoading } = useCreekSearch({
    query: debouncedSearchQuery,
    stateCode: selectedState,
    countyId: selectedCounty,
    page: currentPage,
    limit
  });

  // For simple list view (keep for compatibility)
  const { data: creeks, isLoading: creeksLoading } = useCreeks();

  // Display creek data - computed once per render
  const creeksToDisplay = useMemo(() => searchResults?.creeks || creeks || [], [searchResults, creeks]);

  // Extract creek IDs for batch favorite query
  const creekIds = useMemo(() => creeksToDisplay.map((creek: any) => creek.id), [creeksToDisplay]);

  // Use batch favorite query instead of individual queries
  const { data: batchFavorites, isLoading: favoritesLoading } = useBatchCreekFavorites(creekIds, userId);

  // Helper function to convert state names to abbreviations
  const convertStateNameToAbbrev = (stateName: string): string | null => {
    const stateMap: Record<string, string> = {
      'Ohio': 'OH',
      'Indiana': 'IN', 
      'Kentucky': 'KY',
      'Tennessee': 'TN',
      'Pennsylvania': 'PA',
      'West Virginia': 'WV',
      'Michigan': 'MI',
      'Illinois': 'IL'
    };
    return stateMap[stateName] || null;
  };

  // Get unique states from current creek results for pooled weather alerts
  const currentStates = useMemo(() => {
    const stateSet = new Set<string>();
    if (creeksToDisplay?.length) {
      creeksToDisplay.forEach(creek => {
        if (creek.county?.stateName) {
          // Convert full state name to abbreviation for weather API
          const stateAbbrev = convertStateNameToAbbrev(creek.county.stateName);
          if (stateAbbrev) {
            stateSet.add(stateAbbrev);
          }
        }
      });
    }
    return Array.from(stateSet);
  }, [creeksToDisplay]);

  // Fetch pooled weather alerts for all states
  const { data: pooledWeatherAlerts } = useQuery({
    queryKey: ['weather-alerts-pooled', currentStates],
    queryFn: async () => {
      if (currentStates.length === 0) return {};
      
      const alertsByState: Record<string, any[]> = {};
      
      // Fetch alerts for each state sequentially to avoid rate limits
      for (const state of currentStates) {
        try {
          const response = await fetch(`/api/weather-enhanced/alerts/state/${state}`);
          if (response.ok) {
            const data = await response.json();
            alertsByState[state] = data.alerts || [];
          } else {
            console.warn(`Failed to fetch alerts for ${state}: ${response.status}`);
            alertsByState[state] = [];
          }
        } catch (error) {
          console.warn(`Failed to fetch alerts for ${state}:`, error);
          alertsByState[state] = [];
        }
        
        // Add small delay between requests to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      return alertsByState;
    },
    enabled: currentStates.length > 0,
    staleTime: 30 * 60 * 1000, // 30 minutes cache
    refetchInterval: 5 * 60 * 1000 // Refresh every 5 minutes
  });

  // Function to get alerts for a specific creek based on its state
  const getAlertsForCreek = (creek: any): any[] => {
    if (!pooledWeatherAlerts || !creek.county?.stateName) return [];
    
    const stateAbbrev = convertStateNameToAbbrev(creek.county.stateName);
    if (!stateAbbrev) return [];
    
    return pooledWeatherAlerts[stateAbbrev] || [];
  };

  // Loading state
  const isLoading = searchLoading || creeksLoading || favoritesLoading;

  // Calculate loading percentage for user feedback
  const [loadingPercentage, setLoadingPercentage] = useState(0);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    if (isLoading) {
      // Reset the percentage when loading starts
      setLoadingPercentage(0);

      // Simulate progress to provide feedback to users
      const simulateProgress = () => {
        setLoadingPercentage(prev => {
          // Cap at 90% until actually loaded
          const newValue = prev + (2 * Math.random());
          return Math.min(newValue, 90);
        });

        timeoutId = setTimeout(simulateProgress, 200);
      };

      simulateProgress();
    } else {
      // When finished loading, set to 100%
      setLoadingPercentage(100);
    }

    return () => {
      clearTimeout(timeoutId);
    };
  }, [isLoading]);

  // Fetch favorited creeks separately, so we can show them even while the main data is loading
  const { data: favoritedCreekData, isLoading: isFavoritedCreeksLoading } = useCreekFavorites(userId);

  if (isLoading) {
    return (
      <div className="flex flex-col space-y-8 px-4">
        {/* Loading indicator */}
        <div className="flex flex-col items-center justify-center min-h-[30vh] space-y-4">
          <div className="animate-spin h-12 w-12 border-4 border-primary rounded-full border-t-transparent" />
          <div className="w-full max-w-md bg-gray-200 rounded-full h-2.5">
            <div 
              className="bg-primary h-2.5 rounded-full transition-all duration-300 ease-out" 
              style={{ width: `${loadingPercentage}%` }}
            ></div>
          </div>
          <p className="text-center text-muted-foreground">
            Loading creek data ({Math.round(loadingPercentage)}%)...
          </p>
          <div className="text-center max-w-md text-sm text-muted-foreground">
            <p>The creek database is quite large and may take a moment to load.</p>
            <p className="mt-1">Your favorite creeks are available below for quick access.</p>
          </div>
        </div>

        {/* Cached favorited creeks section */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Your Favorite Creeks</h2>
          {isFavoritedCreeksLoading ? (
            <div className="p-4 text-center">
              <div className="animate-spin h-6 w-6 border-4 border-primary rounded-full border-t-transparent mx-auto" />
            </div>
          ) : !favoritedCreekData || favoritedCreekData.length === 0 ? (
            <Card className="p-4">
              <p className="text-muted-foreground text-center">
                No favorite creeks yet. Once the page loads, you can favorite creeks by tapping the heart icon.
              </p>
            </Card>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Access your favorite creeks while the full database loads:
              </p>
              <FavoritedCreeks userId={userId} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const totalPages = searchResults?.totalPages || 1;

  return (
    <div className="space-y-8">
      <div className="border-b pb-8">
        <h1 className="text-4xl font-bold">Creeks</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Explore, search, and favorite creek information and water levels
        </p>
      </div>

      {/* Mobile guide for favoriting creeks */}
      <div className="bg-muted p-4 rounded-lg mb-4 md:hidden">
        <h3 className="font-semibold flex items-center">
          <HeartIcon className="h-4 w-4 mr-2" />
          How to Favorite Creeks
        </h3>
        <p className="text-sm mt-2 text-muted-foreground">
          To favorite creeks for quick access:
        </p>
        <ol className="list-decimal ml-5 text-sm mt-1 text-muted-foreground">
          <li>Tap the heart icon on any creek to favorite it</li>
          <li>Favorited creeks will appear in your favorites list for quick access</li>
          <li>Check your favorites any time for quick access to creek information</li>
        </ol>
      </div>

      {/* Favorited Creeks Component */}
      <div className="mb-8">
        <FavoritedCreeks userId={userId} />
      </div>

      {/* Search and filter section */}
      <div className="border-t pt-8 space-y-6">
        {/* State filter buttons */}
        <div>
          <h3 className="text-lg font-medium mb-3">Select State</h3>
          <div className="flex flex-wrap gap-2">
            <Button 
              variant={!selectedState ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setSelectedState(undefined);
                setSelectedCounty(undefined);
              }}
            >
              All States
            </Button>
            {stateOptions.map((state: any) => (
              <Button
                key={state.code}
                variant={selectedState === state.code ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setSelectedState(state.code);
                  setSelectedCounty(undefined);
                }}
              >
                {state.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Search and county filter */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            {selectedState && (
              <div className="space-y-3">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-lg font-medium">Select County</h3>
                  <span className="text-sm text-muted-foreground">
                    Showing {creeksToDisplay.length} of {searchResults?.total || 0} creeks
                  </span>
                </div>
                <Select
                  value={selectedCounty?.toString() || 'all'}
                  onValueChange={(value) => setSelectedCounty(value !== 'all' ? parseInt(value) : undefined)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All Counties" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Counties</SelectItem>
                    {counties?.map((county: any) => (
                      <SelectItem key={county.id} value={county.id.toString()}>
                        {county.countyName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div>
            <h3 className="text-lg font-medium mb-3">Search</h3>
            <Input
              placeholder="Search creeks by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Creek listings */}
      <FavoriteStatusContext.Provider value={{ favorites: batchFavorites || null, isLoading: favoritesLoading }}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {creeksToDisplay.length === 0 ? (
            <div className="text-center py-10 col-span-full">
              <p className="text-muted-foreground">No creeks found matching your search criteria.</p>
            </div>
          ) : (
            creeksToDisplay.map((creek: any) => (
              <CreekCard 
                key={creek.id} 
                creek={creek} 
                userId={userId} 
                pooledAlerts={getAlertsForCreek(creek)}
              />
            ))
          )}
        </div>
      </FavoriteStatusContext.Provider>

      {/* Pagination controls */}
      {searchResults && totalPages > 1 && (
        <div className="flex justify-center mt-6">
          <SimplePagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </div>
  );
}

function CreekCard({ creek, userId, pooledAlerts = [] }: { creek: any; userId: number; pooledAlerts?: any[] }) {
  // Get favorites data from context
  const { favorites, isLoading: favoritesLoading } = useContext(FavoriteStatusContext);

  // Get this creek's favorite status from the batch results
  const favoriteStatus = useMemo(() => {
    if (!favorites) return { isFavorite: false };
    return favorites[creek.id] || { isFavorite: false, creekId: creek.id, favoriteId: null };
  }, [favorites, creek.id]);

  // Fallback to individual query if needed (useful for other pages)
  const { data: individualFavoriteStatus } = useCreekFavorite(
    creek.id, 
    favorites ? undefined : userId // Only run if no batch data is available
  );

  // Use data from batch or individual query
  const finalFavoriteStatus = favorites ? favoriteStatus : individualFavoriteStatus;

  // Use pooled alerts instead of individual API calls to avoid rate limits
  const alertsData = { alerts: pooledAlerts, success: true };
  const alertsLoading = false;

  // Favorite mechanism
  const { toast } = useToast();

  // Mutation for favoriting
  const toggleFavorite = useToggleFavorite();

  const handleToggleFavorite = () => {
    toggleFavorite.mutate({ creekId: creek.id, userId });
  };

  // Helper function to get alert badge details
  const getWeatherAlertBadge = () => {
    if (alertsLoading || !alertsData?.alerts?.length) return null;

    const alert = alertsData.alerts[0]; // Use the first alert
    const severity = alert.severity?.toLowerCase() || 'moderate';
    
    // Use proper const declarations to avoid hoisting issues
    const alertStyles = (() => {
      if (severity === 'extreme' || severity === 'severe') {
        return {
          bgColor: 'bg-red-500',
          textColor: 'text-white',
          icon: <AlertTriangle className="h-4 w-4" />
        };
      } else if (severity === 'moderate') {
        return {
          bgColor: 'bg-yellow-500',
          textColor: 'text-white',
          icon: <AlertCircle className="h-4 w-4" />
        };
      } else {
        return {
          bgColor: 'bg-orange-500',
          textColor: 'text-white',
          icon: <AlertCircle className="h-4 w-4" />
        };
      }
    })();
    
    const { bgColor, textColor, icon } = alertStyles;

    return {
      content: `${alert.event}`,
      tooltip: `${alert.headline} - Valid until ${new Date(alert.expires).toLocaleDateString()}`,
      className: `${bgColor} ${textColor} inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full`,
      icon: icon
    };
  };

  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow duration-300">
      <div className="p-6">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div className="flex-1">
            <div className="flex justify-between items-start md:hidden">
              <h2 className="text-2xl font-semibold">{creek.name}</h2>
              <Button
                size="icon"
                variant={finalFavoriteStatus?.isFavorite ? "default" : "outline"}
                onClick={handleToggleFavorite}
                className={finalFavoriteStatus?.isFavorite ? "text-white bg-blue-500 hover:bg-blue-600" : ""}
                title={finalFavoriteStatus?.isFavorite ? "Remove from favorites" : "Add to favorites"}
              >
                <HeartIcon className={`h-4 w-4 ${finalFavoriteStatus?.isFavorite ? "fill-current" : ""}`} />
              </Button>
            </div>

            {/* Desktop header - hidden on mobile */}
            <div className="hidden md:block">
              <h2 className="text-2xl font-semibold">{creek.name}</h2>
              <p className="text-muted-foreground">
                USGS ID: {creek.usgsId}
              </p>
              {creek.county && (
                <p className="text-sm text-muted-foreground mt-1">
                  {creek.county.countyName}, {creek.county.stateName}
                </p>
              )}
            </div>
          </div>

          <div className="flex-shrink-0 flex flex-row md:flex-col items-center gap-2">
            <div className="hidden md:flex justify-end mb-2">
              <Button
                size="icon"
                variant={finalFavoriteStatus?.isFavorite ? "default" : "outline"}
                onClick={handleToggleFavorite}
                className={finalFavoriteStatus?.isFavorite ? "text-white bg-blue-500 hover:bg-blue-600" : ""}
                title={finalFavoriteStatus?.isFavorite ? "Remove from favorites" : "Add to favorites"}
              >
                <HeartIcon className={`h-4 w-4 ${finalFavoriteStatus?.isFavorite ? "fill-current" : ""}`} />
              </Button>
            </div>

            <div className="flex flex-col items-center">
              {(() => {
                const alertBadge = getWeatherAlertBadge();
                if (alertBadge) {
                  return (
                    <>
                      <span className="text-sm text-muted-foreground">Weather Alert</span>
                      <div className="flex items-center justify-center mt-1" title={alertBadge.tooltip}>
                        <Badge className={alertBadge.className}>
                          {alertBadge.icon}
                          <span className="ml-1 text-xs font-medium">{alertBadge.content}</span>
                        </Badge>
                      </div>
                    </>
                  );
                } else {
                  return (
                    <>
                      <span className="text-sm text-muted-foreground">Conditions</span>
                      <div className="flex items-center justify-center mt-1">
                        <CreekWeatherIcon 
                          metadata={creek.metadata} 
                          baselineDepth={creek.baselineDepth ? parseFloat(creek.baselineDepth) : null}
                          baselineFlow={creek.baselineFlow ? parseFloat(creek.baselineFlow) : null}
                          showLabel={true}
                        />
                      </div>
                    </>
                  );
                }
              })()}
            </div>
          </div>
        </div>

        {/* Enhanced Depth and Flow Display */}
        <div className="mt-4 space-y-3">
          {/* Current Water Conditions - Prominent Display */}
          {(() => {
            // Extract current depth and flow from metadata
            const depthSeries = creek.metadata?.value?.timeSeries?.find((series: any) => 
              series?.variable?.variableCode?.[0]?.value === '00065'
            );
            const flowSeries = creek.metadata?.value?.timeSeries?.find((series: any) => 
              series?.variable?.variableCode?.[0]?.value === '00060'
            );
            
            const currentDepth = depthSeries?.values?.[0]?.value?.[0]?.value
              ? parseFloat(depthSeries.values[0].value[0].value)
              : null;
            const currentFlow = flowSeries?.values?.[0]?.value?.[0]?.value
              ? parseFloat(flowSeries.values[0].value[0].value)
              : null;
            
            const baselineDepth = creek.baselineDepth ? parseFloat(String(creek.baselineDepth)) : null;
            const baselineFlow = creek.baselineFlow ? parseFloat(String(creek.baselineFlow)) : null;
            
            // Calculate status
            const depthPercentage = currentDepth && baselineDepth 
              ? Math.round((currentDepth / baselineDepth) * 100)
              : null;
            
            const getDepthStatus = () => {
              if (!depthPercentage) return 'unknown';
              if (depthPercentage > 120) return 'high';
              if (depthPercentage < 80) return 'low';
              return 'normal';
            };
            
            const depthStatus = getDepthStatus();
            
            if (currentDepth || currentFlow) {
              return (
                <div className="bg-muted/30 rounded-lg p-3">
                  <div className="text-sm font-medium text-muted-foreground mb-2">Current Conditions</div>
                  <div className="grid grid-cols-2 gap-3">
                    {currentDepth && (
                      <div className="bg-white rounded border p-2 text-center">
                        <div className="text-xs text-muted-foreground">Depth</div>
                        <div className={`text-lg font-bold ${
                          depthStatus === 'high' ? 'text-blue-600' :
                          depthStatus === 'normal' ? 'text-green-600' :
                          depthStatus === 'low' ? 'text-orange-600' :
                          'text-gray-600'
                        }`}>
                          {currentDepth.toFixed(2)} ft
                        </div>
                        {depthPercentage && (
                          <div className="text-xs text-muted-foreground">
                            {depthPercentage}% baseline
                          </div>
                        )}
                      </div>
                    )}
                    {currentFlow && (
                      <div className="bg-white rounded border p-2 text-center">
                        <div className="text-xs text-muted-foreground">Flow</div>
                        <div className="text-lg font-bold text-emerald-600">
                          {currentFlow.toFixed(1)} cfs
                        </div>
                        {currentFlow && baselineFlow && (
                          <div className="text-xs text-muted-foreground">
                            {Math.round((currentFlow / baselineFlow) * 100)}% baseline
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  
                  {/* Fishing Conditions Indicator */}
                  {depthStatus !== 'unknown' && (
                    <div className="mt-2 text-center">
                      <Badge 
                        variant="outline"
                        className={`text-xs ${
                          depthStatus === 'high' ? 'border-blue-200 text-blue-700 bg-blue-50' :
                          depthStatus === 'normal' ? 'border-green-200 text-green-700 bg-green-50' :
                          'border-orange-200 text-orange-700 bg-orange-50'
                        }`}
                      >
                        {depthStatus === 'high' ? '🌊 High Water' : 
                         depthStatus === 'normal' ? '✓ Good Conditions' : 
                         '⚠️ Low Water'}
                      </Badge>
                    </div>
                  )}
                </div>
              );
            }
            return null;
          })()}
          
          {/* Basic Info Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <span className="block text-sm text-muted-foreground">Last Updated</span>
              <span className="text-sm">{new Date(creek.lastUpdated).toLocaleString()}</span>
            </div>
            <div>
              <span className="block text-sm text-muted-foreground">Status</span>
              <Badge variant={creek.active ? "default" : "secondary"}>
                {creek.active ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="md:hidden">
              <span className="block text-sm text-muted-foreground">USGS ID</span>
              <span className="text-sm">{creek.usgsId}</span>
            </div>
          </div>
        </div>

        {creek.county && (
          <div className="mt-2">
            <span className="block text-sm text-muted-foreground">County</span>
            <span>{creek.county.countyName}, {creek.county.stateName}</span>
          </div>
        )}

        <div className="flex justify-between mt-4">
          <Button 
            onClick={() => window.open(`https://waterdata.usgs.gov/monitoring-location/${creek.usgsId}`, '_blank')}
            variant="outline"
            size="sm"
          >
            <ExternalLinkIcon className="h-4 w-4 mr-2" />
            View USGS Data
          </Button>

          <Link href={createCreekUrl(creek)} className="inline-block">
            <Button
              variant="ghost"
              size="sm"
            >
              Show Details
              <ChevronRightIcon className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}