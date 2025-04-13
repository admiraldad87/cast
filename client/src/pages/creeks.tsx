
import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pagination } from '@/components/ui/pagination';
import { HeartIcon, MessageCircleIcon, ChevronRightIcon, ExternalLinkIcon, RefreshCwIcon } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useCreeks, useCreek, useRefreshCreekData } from '@/hooks/use-creeks';
import { useCreekSearch, useCounties } from '@/hooks/use-creek-search';
import { useCreekFavorite, useToggleFavorite, useBatchCreekFavorites, useCreekFavorites } from '@/hooks/use-creek-favorites';
import { useCreekComments, useAddComment, useDeleteComment } from '@/hooks/use-creek-comments';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link } from 'wouter';
import { Badge } from '@/components/ui/badge';
import FavoritedCreeks from '@/components/creeks/favorited-creeks';
import CreekWeatherIcon from '@/components/creeks/creek-weather-icon';
import USGSChart from '@/components/creeks/usgs-chart';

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
  const { data: counties } = useCounties();
  const { data: searchResults, isLoading: searchLoading } = useCreekSearch({
    query: debouncedSearchQuery,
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-8">
        <div className="md:col-span-2">
          <Input
            placeholder="Search creeks by name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full"
          />
        </div>
        <div>
          <Select
            value={selectedCounty?.toString() || 'all'}
            onValueChange={(value) => setSelectedCounty(value !== 'all' ? parseInt(value) : undefined)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Filter by county" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Counties</SelectItem>
              {counties?.map((county: any) => (
                <SelectItem key={county.id} value={county.id.toString()}>
                  {county.countyName}, {county.stateName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
              <CreekCard key={creek.id} creek={creek} userId={userId} />
            ))
          )}
        </div>
      </FavoriteStatusContext.Provider>

      {/* Pagination controls */}
      {searchResults && totalPages > 1 && (
        <div className="flex justify-center mt-6">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </div>
  );
}

function CreekCard({ creek, userId }: { creek: any; userId: number }) {
  const [showDetails, setShowDetails] = useState(false);
  const [comment, setComment] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  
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
  
  // Only load comments when details are shown
  const { data: comments, isLoading: commentsLoading } = useCreekComments(showDetails ? creek.id : undefined);
  
  // Add refresh capability using our new hook
  const refreshCreekData = useRefreshCreekData();
  const { toast } = useToast();
  
  // Mutations
  const toggleFavorite = useToggleFavorite();
  const addComment = useAddComment();
  const deleteComment = useDeleteComment();
  
  const handleToggleFavorite = () => {
    toggleFavorite.mutate({ creekId: creek.id, userId });
  };
  
  const handleAddComment = () => {
    if (!comment.trim()) return;
    
    addComment.mutate({
      creekId: creek.id,
      userId,
      content: comment
    }, {
      onSuccess: () => setComment('')
    });
  };
  
  const handleDeleteComment = (commentId: number) => {
    deleteComment.mutate({ commentId, creekId: creek.id });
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
              <span className="text-sm text-muted-foreground">Conditions</span>
              <div className="flex items-center justify-center mt-1">
                <CreekWeatherIcon 
                  metadata={creek.metadata} 
                  baselineDepth={creek.baselineDepth ? parseFloat(creek.baselineDepth) : null}
                  baselineFlow={creek.baselineFlow ? parseFloat(creek.baselineFlow) : null}
                  showLabel={true}
                />
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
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
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDetails(!showDetails)}
          >
            {showDetails ? "Hide Details" : "Show Details"}
            <ChevronRightIcon className={`h-4 w-4 ml-1 transition-transform ${showDetails ? 'rotate-90' : ''}`} />
          </Button>
        </div>
      </div>
      
      {/* Expanded details section */}
      {showDetails && (
        <div className="border-t p-6">
          <Tabs defaultValue="comments">
            <TabsList className="mb-4">
              <TabsTrigger value="comments">Comments</TabsTrigger>
              <TabsTrigger value="details">Creek Details</TabsTrigger>
            </TabsList>
            
            <TabsContent value="comments">
              <div className="space-y-4">
                {/* Comment form */}
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Add a comment..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="flex-grow"
                  />
                  <Button onClick={handleAddComment} disabled={!comment.trim()}>
                    Post
                  </Button>
                </div>
                
                {/* Comment list */}
                <div className="space-y-4 max-h-[400px] overflow-y-auto">
                  {commentsLoading ? (
                    <div className="py-4 text-center">
                      <div className="animate-spin h-5 w-5 border-2 border-primary rounded-full border-t-transparent mx-auto" />
                    </div>
                  ) : comments?.length > 0 ? (
                    comments.map((comment: any) => (
                      <div key={comment.id} className="p-3 bg-muted rounded-md">
                        <div className="flex justify-between">
                          <span className="font-medium">{comment.user?.username || 'Anonymous'}</span>
                          <div className="flex gap-2">
                            <span className="text-xs text-muted-foreground">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </span>
                            {(userId === comment.userId) && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5"
                                onClick={() => handleDeleteComment(comment.id)}
                              >
                                <span className="text-xs text-red-500">×</span>
                              </Button>
                            )}
                          </div>
                        </div>
                        <p className="mt-1 text-sm">{comment.content}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted-foreground text-center py-4">No comments yet. Be the first to add one!</p>
                  )}
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="details">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-medium">Creek Details</h3>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="flex items-center gap-1"
                    onClick={() => {
                      setIsRefreshing(true);
                      refreshCreekData.mutate(creek.id, {
                        onSuccess: () => {
                          setIsRefreshing(false);
                          toast({
                            title: "Creek data updated!",
                            description: `Latest data from USGS for ${creek.name} has been loaded.`,
                            variant: "default"
                          });
                        },
                        onError: (error) => {
                          setIsRefreshing(false);
                          toast({
                            title: "Update failed",
                            description: "Could not refresh creek data. Please try again later.",
                            variant: "destructive"
                          });
                          console.error('Creek refresh error:', error);
                        }
                      });
                    }}
                    disabled={isRefreshing}
                  >
                    <RefreshCwIcon className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
                    {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
                  </Button>
                </div>
                
                {creek.description && (
                  <div>
                    <h3 className="font-medium">Description</h3>
                    <p className="text-sm text-muted-foreground">{creek.description}</p>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-medium">USGS ID</h3>
                    <p className="text-sm">{creek.usgsId}</p>
                  </div>
                  <div>
                    <h3 className="font-medium">Location</h3>
                    <p className="text-sm">
                      {creek.latitude && creek.longitude 
                        ? `${parseFloat(String(creek.latitude)).toFixed(5)}, ${parseFloat(String(creek.longitude)).toFixed(5)}` 
                        : 'Location not available'}
                    </p>
                  </div>
                </div>
                
                {/* USGS Chart Display */}
                {creek.metadata?.value?.timeSeries && (
                  <div className="mb-6">
                    <h3 className="font-medium mb-3">USGS Data Chart</h3>
                    <USGSChart 
                      creekId={creek.id}
                      usgsId={creek.usgsId}
                      timeSeries={creek.metadata.value.timeSeries}
                      // For gage height (depth) chart
                      parameterCode="00065"
                      title="Creek Depth Chart"
                      yAxisLabel="Gage Height (ft)"
                      color="#3b82f6"
                    />
                    
                    <div className="mt-4">
                      <USGSChart 
                        creekId={creek.id}
                        usgsId={creek.usgsId}
                        timeSeries={creek.metadata.value.timeSeries}
                        // For discharge (flow) chart
                        parameterCode="00060"
                        title="Creek Flow Chart"
                        yAxisLabel="Discharge (cfs)"
                        color="#10b981"
                      />
                    </div>
                  </div>
                )}
                
                {creek.metadata && (
                  <div>
                    <h3 className="font-medium">Additional Information</h3>
                    <div className="space-y-2 mt-2">
                      {creek.metadata.value?.timeSeries && (
                        <div className="grid grid-cols-2 gap-4">
                          {creek.metadata.value.timeSeries.map((series: any, index: number) => {
                            // Extract meaningful information from time series data
                            const variableName = series.variable?.variableName || 'Unknown Variable';
                            const variableDescription = series.variable?.variableDescription || '';
                            const unit = series.variable?.unit?.unitCode || '';
                            const latestValue = series.values?.[0]?.value?.[0]?.value || 'No data';
                            const timeStamp = series.values?.[0]?.value?.[0]?.dateTime || '';
                            
                            // Format date if available
                            const formattedDate = timeStamp ? 
                              new Date(timeStamp).toLocaleString() : 'No timestamp';
                            
                            return (
                              <div key={index} className="bg-muted p-3 rounded">
                                <h4 className="font-medium text-sm">{variableName}</h4>
                                <p className="text-xs text-muted-foreground">{variableDescription}</p>
                                <div className="mt-1">
                                  <span className="text-sm font-bold">{latestValue} {unit}</span>
                                  <p className="text-xs text-muted-foreground">as of {formattedDate}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                      
                      {/* If there's no time series data, display other metadata */}
                      {!creek.metadata.value?.timeSeries && (
                        <div className="p-2 bg-muted rounded">
                          <p className="text-sm">No flow or measurement data available</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </Card>
  );
}
