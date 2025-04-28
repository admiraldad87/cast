import { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useCreek, useCreekBySlug, useRefreshCreekData } from '@/hooks/use-creeks';
import { useCreekFavorite, useToggleFavorite } from '@/hooks/use-creek-favorites';
import { useCreekComments, useAddComment, useDeleteComment } from '@/hooks/use-creek-comments';
import { Heart, MessageCircle, ArrowLeft, RefreshCw, ExternalLink, LogIn } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import USGSChart from '@/components/creeks/usgs-chart';
import CreekWeatherIcon from '@/components/creeks/creek-weather-icon';
import CreekLoading from '@/components/creeks/creek-loading';
import { useUser } from '@/hooks/use-user';
import { getCreekIdFromSlug, trackCreekSlug, slugify } from '@/utils/url-helpers';

// Define interfaces for type safety
interface CreekComment {
  id: number;
  userId: number;
  creekId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  username?: string;
  isOwnComment?: boolean;
}

export default function CreekDetailsPage() {
  // ==== HOOKS SECTION - All hooks must be defined here unconditionally ====
  const { slug } = useParams<{ slug: string }>();
  const [comment, setComment] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showError, setShowError] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { user, isLoggedIn } = useUser();
  
  // Figure out which creek ID to use
  const [creekId, setCreekId] = useState<number | null>(null);
  
  // Query hooks that depend on the creek ID
  const { data: creek, isLoading: isCreekLoading, error: creekError } = useCreek(
    creekId || 0,
    !!creekId // Only enabled if we have a creek ID
  );
  
  const { data: favoriteStatus, isLoading: isFavoriteLoading } = useCreekFavorite(
    creekId || 0,
    isLoggedIn ? user?.id : undefined
  );
  
  const { 
    data: comments, 
    isLoading: isCommentsLoading
  } = useCreekComments(creekId || undefined);
  
  // Mutation hooks
  const toggleFavorite = useToggleFavorite();
  const addComment = useAddComment();
  const deleteComment = useDeleteComment();
  const refreshCreekData = useRefreshCreekData();
  
  // Slug lookup to get creek ID if needed
  const slugLookupResult = useCreekBySlug(typeof slug === 'string' ? slug : undefined);
  
  // ==== EFFECTS SECTION ====
  
  // Effect to determine the creek ID from the slug
  useEffect(() => {
    if (!slug) return;
    
    let id: number | null = null;
    
    // Try parsing as direct numeric ID
    if (!isNaN(parseInt(slug))) {
      id = parseInt(slug);
    } 
    // Check for old style ID-name format
    else {
      const extractedId = getCreekIdFromSlug(slug);
      if (extractedId) {
        id = extractedId;
      }
    }
    
    // If we found an ID directly, use it
    if (id) {
      setCreekId(id);
      return;
    }
    
    // Otherwise use the result from the slug lookup
    if (slugLookupResult.creekId) {
      setCreekId(slugLookupResult.creekId);
    }
  }, [slug, slugLookupResult.creekId]);
  
  // Effect to delay showing error state
  useEffect(() => {
    let errorTimer: NodeJS.Timeout;
    
    // If there's an error or no creek data and we're not loading, start timer
    if ((creekError || !creek) && !isCreekLoading && creekId) {
      errorTimer = setTimeout(() => {
        setShowError(true);
      }, 5000); // Wait 5 seconds before showing error
    } else {
      // Reset error state when loading starts or data arrives
      setShowError(false);
    }
    
    return () => {
      if (errorTimer) clearTimeout(errorTimer);
    };
  }, [creekError, creek, isCreekLoading, creekId]);
  
  // ==== HANDLERS SECTION ====
  
  // Handle favoriting with auth check
  const handleToggleFavorite = () => {
    if (!creek) return;
    
    // Check if user is logged in before trying to favorite
    if (!isLoggedIn || !user) {
      // Redirect to login page with this page as redirect target
      const currentPath = window.location.pathname;
      toast({
        title: 'Authentication required',
        description: 'Please log in to favorite creeks',
        variant: 'default',
      });
      setLocation(`/login?ref=${encodeURIComponent(currentPath)}`);
      return;
    }
    
    toggleFavorite.mutate(
      { 
        creekId: creek.id, 
        userId: user.id
      },
      {
        onSuccess: () => {
          toast({
            title: favoriteStatus?.isFavorite ? 'Removed from favorites' : 'Added to favorites',
            description: favoriteStatus?.isFavorite ? 
              `${creek.name} removed from your favorites` : 
              `${creek.name} added to your favorites`,
          });
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Failed to update favorite status',
            variant: 'destructive',
          });
        }
      }
    );
  };
  
  // Handle comment submission with auth check
  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || !creek) return;
    
    // Check if user is logged in before trying to comment
    if (!isLoggedIn || !user) {
      // Redirect to login page with this page as redirect target
      const currentPath = window.location.pathname;
      toast({
        title: 'Authentication required',
        description: 'Please log in to add comments',
        variant: 'default',
      });
      setLocation(`/login?ref=${encodeURIComponent(currentPath)}`);
      return;
    }
    
    addComment.mutate(
      { 
        creekId: creek.id, 
        content: comment,
        userId: user.id 
      },
      {
        onSuccess: () => {
          setComment('');
          toast({
            title: 'Comment added',
            description: 'Your comment has been added',
          });
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Failed to add comment',
            variant: 'destructive',
          });
        }
      }
    );
  };
  
  // Handle refresh creek data
  const handleRefreshCreekData = () => {
    if (!creek) return;
    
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
  };
  
  // ==== RENDER SECTION ====
  
  // Loading state - show loading component even if we have an error, 
  // as long as we're still in the loading state
  if (isCreekLoading || !creekId) {
    return (
      <div className="container py-8">
        <div className="mb-6">
          <Link href="/creeks">
            <Button variant="outline" size="sm" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Creeks
            </Button>
          </Link>
          <Skeleton className="h-10 w-2/3 mb-2" />
          <Skeleton className="h-6 w-1/2" />
        </div>
        
        <CreekLoading 
          message="Loading creek data" 
          minimumLoadTime={2000} // Ensure fish animation shows for at least 2 seconds
        />
      </div>
    );
  }
  
  // Error state - only show after loading is complete and error timer has elapsed
  if ((creekError || !creek) && !isCreekLoading && showError) {
    return (
      <div className="container py-8">
        <Link href="/creeks">
          <Button variant="outline" size="sm" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Creeks
          </Button>
        </Link>
        
        <Card className="bg-destructive/10 border-destructive">
          <CardHeader>
            <CardTitle>Error Loading Creek</CardTitle>
            <CardDescription>
              We couldn't load the creek details. Please try again later.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Link href="/creeks">
              <Button>Return to Creek List</Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }
  
  // If there's an error but we're still in the waiting period, show loading
  if ((creekError || !creek) && !isCreekLoading && !showError) {
    return (
      <div className="container py-8">
        <div className="mb-6">
          <Link href="/creeks">
            <Button variant="outline" size="sm" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Creeks
            </Button>
          </Link>
          <Skeleton className="h-10 w-2/3 mb-2" />
          <Skeleton className="h-6 w-1/2" />
        </div>
        
        <CreekLoading 
          message="Fetching creek data..." 
          minimumLoadTime={5000} // Show loading for at least 5 seconds
        />
      </div>
    );
  }
  
  // If we have creek data, render the full page
  if (!creek) {
    return null; // This shouldn't happen because of the checks above, but TypeScript needs it
  }
  
  return (
    <div className="container py-8">
      <div className="mb-6">
        <Link href="/creeks">
          <Button variant="outline" size="sm" className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Creeks
          </Button>
        </Link>
        
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center">
              <h1 className="text-3xl font-bold">{creek.name}</h1>
              {creek.metadata && (
                <div className="ml-3 flex items-center">
                  <CreekWeatherIcon 
                    metadata={creek.metadata} 
                    baselineDepth={creek.baselineDepth} 
                    baselineFlow={creek.baselineFlow}
                    showTooltip={true}
                    showTrend={true}
                    showLabel={true}
                    className="h-6 w-6"
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              {creek.county && (
                <Badge variant="outline">
                  {creek.county.countyName}, {creek.county.stateName}
                </Badge>
              )}
              {creek.baselineFlow && (
                <Badge variant="secondary">
                  Baseline Flow: {parseFloat(String(creek.baselineFlow)).toFixed(1)} cfs
                </Badge>
              )}
              {creek.baselineDepth && (
                <Badge variant="secondary">
                  Baseline Depth: {parseFloat(String(creek.baselineDepth)).toFixed(1)} ft
                </Badge>
              )}
            </div>
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm"
              className="flex items-center gap-1"
              onClick={handleRefreshCreekData}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh Data'}
            </Button>
            
            {favoriteStatus?.isFavorite ? (
              <Button
                variant="default"
                size="sm"
                className="flex items-center gap-1"
                onClick={handleToggleFavorite}
                disabled={toggleFavorite.isPending || isFavoriteLoading}
              >
                <Heart className="h-4 w-4 mr-1 fill-current" />
                Favorited
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-1"
                onClick={handleToggleFavorite}
                disabled={toggleFavorite.isPending || isFavoriteLoading}
              >
                <Heart className="h-4 w-4 mr-1" />
                Add to Favorites
              </Button>
            )}
            
            <a 
              href={`https://waterdata.usgs.gov/nwis/uv?site_no=${creek.usgsId}`} 
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" size="sm" className="flex items-center gap-1">
                <ExternalLink className="h-4 w-4 mr-1" />
                USGS Data
              </Button>
            </a>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Real-time USGS Data Charts</CardTitle>
              <CardDescription>
                View depth and flow data over time
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Charts display */}
              {creek.metadata?.value?.timeSeries ? (
                <>
                  <div>
                    <h3 className="font-medium mb-3">Creek Depth Chart</h3>
                    <USGSChart 
                      creekId={creek.id}
                      usgsId={creek.usgsId}
                      timeSeries={creek.metadata.value.timeSeries}
                      parameterCode="00065"
                      title="Creek Depth"
                      yAxisLabel="Gage Height (ft)"
                      color="#3b82f6"
                    />
                  </div>
                  
                  <div>
                    <h3 className="font-medium mb-3">Creek Flow Chart</h3>
                    <USGSChart 
                      creekId={creek.id}
                      usgsId={creek.usgsId}
                      timeSeries={creek.metadata.value.timeSeries}
                      parameterCode="00060"
                      title="Creek Flow"
                      yAxisLabel="Discharge (cfs)"
                      color="#10b981"
                    />
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center p-12 bg-muted/30 rounded-md">
                  <p className="text-lg text-muted-foreground">No time series data available</p>
                  <a 
                    href={`https://waterdata.usgs.gov/nwis/uv?site_no=${creek.usgsId}`} 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline mt-2"
                  >
                    View on USGS Website
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Comments section */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Community Comments</CardTitle>
              <CardDescription>
                Share your experiences and observations about this creek
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoggedIn ? (
                <form onSubmit={handleCommentSubmit} className="space-y-4">
                  <Textarea
                    placeholder="Share your experience, tips, or observations about this creek..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="min-h-32"
                  />
                  <Button 
                    type="submit" 
                    className="w-full md:w-auto"
                    disabled={!comment.trim() || addComment.isPending}
                  >
                    {addComment.isPending ? 'Posting...' : 'Post Comment'}
                  </Button>
                </form>
              ) : (
                <Card className="bg-muted/20">
                  <CardContent className="pt-6 pb-4 flex flex-col items-center">
                    <p className="text-center text-muted-foreground mb-4">
                      You need to be logged in to post comments
                    </p>
                    <Link href={`/login?ref=${encodeURIComponent(window.location.pathname)}`}>
                      <Button variant="outline" className="flex items-center gap-2">
                        <LogIn className="h-4 w-4" />
                        Log In to Comment
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              )}
              
              <div className="mt-8 space-y-6">
                <h3 className="text-lg font-medium">
                  {isCommentsLoading ? (
                    <Skeleton className="h-6 w-40" />
                  ) : (
                    `${comments?.length || 0} Comments`
                  )}
                </h3>
                
                {isCommentsLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-24 w-full" />
                    <Skeleton className="h-24 w-full" />
                  </div>
                ) : comments && comments.length > 0 ? (
                  <div className="space-y-4">
                    {comments.map((comment: CreekComment) => (
                      <Card key={comment.id}>
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start">
                            <CardTitle className="text-base">{comment.username || 'Anonymous'}</CardTitle>
                            <span className="text-xs text-muted-foreground">
                              {new Date(comment.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm">{comment.content}</p>
                        </CardContent>
                        {comment.isOwnComment && (
                          <CardFooter className="pt-0 flex justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (!creek) return;
                                deleteComment.mutate(
                                  { commentId: comment.id, creekId: creek.id },
                                  {
                                    onSuccess: () => {
                                      toast({
                                        title: 'Comment deleted',
                                        description: 'Your comment has been deleted',
                                      });
                                    },
                                  }
                                );
                              }}
                              disabled={deleteComment.isPending}
                            >
                              {deleteComment.isPending ? 'Deleting...' : 'Delete'}
                            </Button>
                          </CardFooter>
                        )}
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="bg-muted/20 p-8 rounded-md text-center">
                    <MessageCircle className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">No comments yet. Be the first to share your experience!</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="lg:col-span-1">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Creek Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
                  <h3 className="font-medium">Status</h3>
                  <p className="text-sm">{creek.active ? 'Active' : 'Inactive'}</p>
                </div>
              </div>
              
              <div>
                <h3 className="font-medium">Location</h3>
                <p className="text-sm">
                  {creek.latitude && creek.longitude 
                    ? `${parseFloat(String(creek.latitude)).toFixed(5)}, ${parseFloat(String(creek.longitude)).toFixed(5)}` 
                    : 'Location not available'}
                </p>
              </div>
              
              <div>
                <h3 className="font-medium">Last Updated</h3>
                <p className="text-sm">
                  {new Date(creek.lastUpdated).toLocaleString()}
                </p>
              </div>
              
              {/* Current measurements section */}
              {creek.metadata?.value?.timeSeries && (
                <div>
                  <h3 className="font-medium mb-2">Current Measurements</h3>
                  <div className="grid grid-cols-1 gap-3">
                    {(() => {
                      // Use the exact same matching technique as in the chart component
                      // to ensure consistency in what we consider the gage height series
                      const gageHeightSeries = creek.metadata.value.timeSeries.find((series: any) => {
                        // First check for the specific USGS parameter code (most reliable method)
                        if (series.variable?.variableCode?.[0]?.value === '00065') {
                          return true;
                        }
                        // Fallback to name-based matching
                        return series.variable?.variableName?.toLowerCase().includes('gage height') || 
                               series.variable?.variableDescription?.toLowerCase().includes('gage height');
                      });
                      
                      // Same for flow series
                      const flowSeries = creek.metadata.value.timeSeries.find((series: any) => {
                        // First check for the specific USGS parameter code (most reliable method)
                        if (series.variable?.variableCode?.[0]?.value === '00060') {
                          return true;
                        }
                        // Fallback to name-based matching
                        return series.variable?.variableName?.toLowerCase().includes('discharge') || 
                               series.variable?.variableDescription?.toLowerCase().includes('discharge') ||
                               series.variable?.variableName?.toLowerCase().includes('streamflow') || 
                               series.variable?.variableDescription?.toLowerCase().includes('streamflow');
                      });
                      
                      // Create an array to hold our measurement components
                      const measurements: React.ReactNode[] = [];
                      
                      // Add gage height if we have it
                      if (gageHeightSeries && gageHeightSeries.values?.[0]?.value?.[0]?.value) {
                        const latestValue = gageHeightSeries.values[0].value[0].value;
                        const dateTime = new Date(gageHeightSeries.values[0].value[0].dateTime);
                        
                        measurements.push(
                          <Card key="gage-height" className="overflow-hidden">
                            <div className="bg-blue-50 dark:bg-blue-950 px-4 py-2 border-b">
                              <h4 className="font-medium text-blue-600 dark:text-blue-400">Current Depth</h4>
                            </div>
                            <CardContent className="py-3">
                              <div className="flex items-end gap-2">
                                <span className="text-2xl font-bold">{parseFloat(latestValue).toFixed(2)}</span>
                                <span className="text-sm text-muted-foreground">ft</span>
                              </div>
                              <div className="text-xs text-muted-foreground mt-1">
                                As of {dateTime.toLocaleString()}
                              </div>
                              
                              {creek.baselineDepth && (
                                <div className="mt-2 text-sm">
                                  <span className={`font-medium ${
                                    parseFloat(latestValue) > parseFloat(String(creek.baselineDepth)) * 1.25
                                      ? 'text-orange-500 dark:text-orange-400'
                                      : parseFloat(latestValue) < parseFloat(String(creek.baselineDepth)) * 0.75
                                      ? 'text-blue-500 dark:text-blue-400'
                                      : 'text-green-500 dark:text-green-400'
                                  }`}>
                                    {parseFloat(latestValue) > parseFloat(String(creek.baselineDepth)) * 1.25
                                      ? 'Above Normal'
                                      : parseFloat(latestValue) < parseFloat(String(creek.baselineDepth)) * 0.75
                                      ? 'Below Normal'
                                      : 'Normal Range'}
                                  </span>
                                  <span className="text-muted-foreground"> (Baseline: {parseFloat(String(creek.baselineDepth)).toFixed(2)} ft)</span>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        );
                      }
                      
                      // Add flow if we have it
                      if (flowSeries && flowSeries.values?.[0]?.value?.[0]?.value) {
                        const latestValue = flowSeries.values[0].value[0].value;
                        const dateTime = new Date(flowSeries.values[0].value[0].dateTime);
                        
                        measurements.push(
                          <Card key="flow" className="overflow-hidden">
                            <div className="bg-green-50 dark:bg-green-950 px-4 py-2 border-b">
                              <h4 className="font-medium text-green-600 dark:text-green-400">Current Flow</h4>
                            </div>
                            <CardContent className="py-3">
                              <div className="flex items-end gap-2">
                                <span className="text-2xl font-bold">{parseFloat(latestValue).toFixed(0)}</span>
                                <span className="text-sm text-muted-foreground">cfs</span>
                              </div>
                              <div className="text-xs text-muted-foreground mt-1">
                                As of {dateTime.toLocaleString()}
                              </div>
                              
                              {creek.baselineFlow && (
                                <div className="mt-2 text-sm">
                                  <span className={`font-medium ${
                                    parseFloat(latestValue) > parseFloat(String(creek.baselineFlow)) * 1.25
                                      ? 'text-blue-500 dark:text-blue-400'
                                      : parseFloat(latestValue) < parseFloat(String(creek.baselineFlow)) * 0.75
                                      ? 'text-orange-500 dark:text-orange-400'
                                      : 'text-green-500 dark:text-green-400'
                                  }`}>
                                    {parseFloat(latestValue) > parseFloat(String(creek.baselineFlow)) * 1.25
                                      ? 'High Flow'
                                      : parseFloat(latestValue) < parseFloat(String(creek.baselineFlow)) * 0.75
                                      ? 'Low Flow'
                                      : 'Normal Flow'}
                                  </span>
                                  <span className="text-muted-foreground"> (Baseline: {parseFloat(String(creek.baselineFlow)).toFixed(0)} cfs)</span>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        );
                      }
                      
                      // Return our measurement components
                      return measurements.length > 0 ? measurements : (
                        <Card>
                          <CardContent className="py-6">
                            <p className="text-center text-muted-foreground">No current measurements available</p>
                          </CardContent>
                        </Card>
                      );
                    })()}
                  </div>
                </div>
              )}
              
              {/* Favorites count */}
              {favoriteStatus?.favoritesCount !== undefined && (
                <div>
                  <h3 className="font-medium">Favorites</h3>
                  <div className="flex items-center gap-2">
                    <Heart className={`h-4 w-4 ${favoriteStatus.isFavorite ? 'fill-red-500 text-red-500' : 'text-muted-foreground'}`} />
                    <p className="text-sm">{favoriteStatus.favoritesCount} {favoriteStatus.favoritesCount === 1 ? 'person' : 'people'} favorited this creek</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Adding nearby creeks card as an example of additional content */}
          <Card>
            <CardHeader>
              <CardTitle>Similar Creeks</CardTitle>
              <CardDescription>Other creeks in the area</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {isCreekLoading ? (
                  <>
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </>
                ) : (
                  <div className="text-center py-4 text-muted-foreground">
                    <p>Similar creeks feature coming soon!</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}