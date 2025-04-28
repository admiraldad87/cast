import { useState, useEffect, useMemo } from 'react';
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
  // Important: All hook calls MUST be at the top level and unconditional
  const { slug } = useParams<{ slug: string }>();
  const [comment, setComment] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showError, setShowError] = useState(false);
  const { toast } = useToast();
  
  // First check if we can directly parse the URL slug as a creek ID
  // or extract it from the old style URL format (id-name)
  const initialCreekId = useMemo(() => {
    if (!slug) return null;
    
    if (!isNaN(parseInt(slug))) {
      // Direct numeric ID
      return parseInt(slug);
    } else {
      // Check for old style ID-name format
      const extractedId = getCreekIdFromSlug(slug);
      if (extractedId) {
        return extractedId;
      }
    }
    return null;
  }, [slug]);

  // If we couldn't find the creek ID directly from the URL,
  // use the slug to look it up
  const slugLookupResult = useCreekBySlug(
    initialCreekId ? null : slug
  );
  
  // Determine the creek ID to use based on our lookups
  const creekId = useMemo(() => {
    return initialCreekId || slugLookupResult.creekId || 0;
  }, [initialCreekId, slugLookupResult.creekId]);
  
  // Get user data to check authentication status
  const { user, isLoggedIn } = useUser();
  
  // Get creek details - only fetch if we have a creek ID
  const { data: creek, isLoading: isCreekLoading, error: creekError } = useCreek(
    creekId,
    false,
    true // Force a refresh to get the latest data
  );
  
  // Get favorite status - make sure we only check if user is logged in and we have a creek ID
  const { data: favoriteStatus, isLoading: isFavoriteLoading } = useCreekFavorite(
    creekId || 0, 
    isLoggedIn ? user?.id : undefined
  );
  const toggleFavorite = useToggleFavorite();
  
  // Get comments
  const { 
    data: comments, 
    isLoading: isCommentsLoading, 
    error: commentsError 
  } = useCreekComments(creekId || undefined);
  
  // Comment mutations
  const addComment = useAddComment();
  const deleteComment = useDeleteComment();
  
  // Refresh creek data
  const refreshCreekData = useRefreshCreekData();
  
  // For redirecting to login
  const [, setLocation] = useLocation();
  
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
  
  // Loading state - show loading component even if we have an error, 
  // as long as we're still in the loading state
  if (isCreekLoading) {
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
  
  // Effect to delay showing error state
  useEffect(() => {
    let errorTimer: NodeJS.Timeout;
    
    // If there's an error or no creek data and we're not loading, start timer
    if ((creekError || !creek) && !isCreekLoading) {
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
  }, [creekError, creek, isCreekLoading]);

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
                               series.variable?.variableName?.toLowerCase().includes('flow');
                      });
                      
                      // Create an array to hold our measurement components
                      const measurements: React.ReactNode[] = [];
                      
                      // Debug logging to help diagnose the issue
                      console.log('Found gage height series:', !!gageHeightSeries);
                      
                      // Process gage height data if available
                      if (gageHeightSeries) {
                        const variableName = gageHeightSeries.variable?.variableName || 'Gage Height';
                        const variableDescription = gageHeightSeries.variable?.variableDescription || '';
                        const unit = gageHeightSeries.variable?.unit?.unitCode || 'ft';
                        
                        // Debug actual values to see what's happening
                        console.log('Gage height series data:', gageHeightSeries.values);
                        
                        // Get the most recent data from the values array - sort by date first
                        let values = gageHeightSeries.values?.[0]?.value || [];
                        
                        // Make a sortable copy with parsed dates
                        let sortableValues = [...values].map(v => ({
                          ...v,
                          parsedDate: new Date(v.dateTime)
                        }));
                        
                        // Sort by most recent first 
                        sortableValues.sort((a, b) => b.parsedDate.getTime() - a.parsedDate.getTime());
                        
                        // Use the most recent value after sorting
                        const latestValue = sortableValues.length > 0 ? sortableValues[0].value : 'No data';
                        const timeStamp = sortableValues.length > 0 ? sortableValues[0].dateTime : '';
                        
                        // Log the raw value from the API
                        console.log('Gage height raw value:', latestValue);
                        
                        // Format date
                        const formattedDate = timeStamp ? new Date(timeStamp).toLocaleString() : 'No timestamp';
                        
                        // Process numeric value
                        let formattedValue = latestValue;
                        let baselineValue = null;
                        let comparisonText = null;
                        
                        if (latestValue !== 'No data') {
                          const numValue = parseFloat(latestValue as string);
                          if (!isNaN(numValue)) {
                            formattedValue = numValue.toFixed(1);
                            
                            if (creek.baselineDepth) {
                              const baselineDepth = parseFloat(String(creek.baselineDepth));
                              baselineValue = baselineDepth.toFixed(1);
                              
                              // Calculate percentage difference from baseline
                              const percentDiff = ((numValue - baselineDepth) / baselineDepth) * 100;
                              
                              if (Math.abs(percentDiff) < 10) {
                                comparisonText = "Near normal levels";
                              } else if (percentDiff > 0) {
                                comparisonText = `${Math.abs(Math.round(percentDiff))}% higher than normal`;
                              } else {
                                comparisonText = `${Math.abs(Math.round(percentDiff))}% lower than normal`;
                              }
                            }
                          }
                        }
                        
                        measurements.push(
                          <div key="gage-height" className="bg-muted p-3 rounded">
                            <h4 className="font-medium text-sm">{variableName}</h4>
                            <p className="text-xs text-muted-foreground">{variableDescription}</p>
                            <div className="mt-1">
                              <span className="text-sm font-bold">{formattedValue} {unit}</span>
                              {baselineValue && (
                                <span className="text-xs text-muted-foreground ml-2">
                                  (Normal: {baselineValue} {unit})
                                </span>
                              )}
                              <p className="text-xs text-muted-foreground">as of {formattedDate}</p>
                              {comparisonText && (
                                <p className="text-xs font-medium mt-1">{comparisonText}</p>
                              )}
                            </div>
                          </div>
                        );
                      }
                      
                      // Process flow data if available
                      if (flowSeries) {
                        const variableName = flowSeries.variable?.variableName || 'Flow';
                        const variableDescription = flowSeries.variable?.variableDescription || '';
                        const unit = flowSeries.variable?.unit?.unitCode || 'cfs';
                        
                        // Debug actual values
                        console.log('Flow series data:', flowSeries.values);
                        
                        // Get the most recent data from the values array - sort by date first
                        let values = flowSeries.values?.[0]?.value || [];
                        
                        // Make a sortable copy with parsed dates
                        let sortableValues = [...values].map(v => ({
                          ...v,
                          parsedDate: new Date(v.dateTime)
                        }));
                        
                        // Sort by most recent first 
                        sortableValues.sort((a, b) => b.parsedDate.getTime() - a.parsedDate.getTime());
                        
                        // Use the most recent value after sorting
                        const latestValue = sortableValues.length > 0 ? sortableValues[0].value : 'No data';
                        const timeStamp = sortableValues.length > 0 ? sortableValues[0].dateTime : '';
                        
                        // Log raw value
                        console.log('Flow raw value:', latestValue);
                        
                        // Format date
                        const formattedDate = timeStamp ? new Date(timeStamp).toLocaleString() : 'No timestamp';
                        
                        // Process numeric value
                        let formattedValue = latestValue;
                        let baselineValue = null;
                        let comparisonText = null;
                        
                        if (latestValue !== 'No data') {
                          const numValue = parseFloat(latestValue as string);
                          if (!isNaN(numValue)) {
                            formattedValue = numValue.toFixed(0);
                            
                            if (creek.baselineFlow) {
                              const baselineFlow = parseFloat(String(creek.baselineFlow));
                              baselineValue = baselineFlow.toFixed(0);
                              
                              // Calculate percentage difference from baseline
                              const percentDiff = ((numValue - baselineFlow) / baselineFlow) * 100;
                              
                              if (Math.abs(percentDiff) < 10) {
                                comparisonText = "Near normal levels";
                              } else if (percentDiff > 0) {
                                comparisonText = `${Math.abs(Math.round(percentDiff))}% higher than normal`;
                              } else {
                                comparisonText = `${Math.abs(Math.round(percentDiff))}% lower than normal`;
                              }
                            }
                          }
                        }
                        
                        measurements.push(
                          <div key="flow" className="bg-muted p-3 rounded">
                            <h4 className="font-medium text-sm">{variableName}</h4>
                            <p className="text-xs text-muted-foreground">{variableDescription}</p>
                            <div className="mt-1">
                              <span className="text-sm font-bold">{formattedValue} {unit}</span>
                              {baselineValue && (
                                <span className="text-xs text-muted-foreground ml-2">
                                  (Normal: {baselineValue} {unit})
                                </span>
                              )}
                              <p className="text-xs text-muted-foreground">as of {formattedDate}</p>
                              {comparisonText && (
                                <p className="text-xs font-medium mt-1">{comparisonText}</p>
                              )}
                            </div>
                          </div>
                        );
                      }
                      
                      // If no specific series were found, render all time series as fallback
                      if (measurements.length === 0) {
                        return creek.metadata.value.timeSeries.map((series: any, index: number) => {
                          const variableName = series.variable?.variableName || 'Unknown Variable';
                          const variableDescription = series.variable?.variableDescription || '';
                          const unit = series.variable?.unit?.unitCode || '';
                          
                          // Get the most recent data from the values array - sort by date first
                          let values = series.values?.[0]?.value || [];
                          
                          // Make a sortable copy with parsed dates
                          let sortableValues = [...values].map((v: any) => ({
                            ...v,
                            parsedDate: new Date(v.dateTime)
                          }));
                          
                          // Sort by most recent first 
                          sortableValues.sort((a: any, b: any) => b.parsedDate.getTime() - a.parsedDate.getTime());
                          
                          // Use the most recent value after sorting
                          const latestValue = sortableValues.length > 0 ? sortableValues[0].value : 'No data';
                          const timeStamp = sortableValues.length > 0 ? sortableValues[0].dateTime : '';
                          
                          const formattedDate = timeStamp ? new Date(timeStamp).toLocaleString() : 'No timestamp';
                          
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
                        });
                      }
                      
                      return measurements;
                    })()}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MessageCircle className="h-5 w-5 mr-2" /> 
                Comments {comments?.length ? `(${comments.length})` : ''}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!isLoggedIn ? (
                // Guest user view - blurred comments with login prompt
                <div className="relative">
                  <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-10 flex flex-col items-center justify-center">
                    <LogIn className="h-8 w-8 text-primary mb-2" />
                    <p className="text-center font-medium">Sign in to view and post comments</p>
                    <p className="text-center text-muted-foreground text-sm mb-4">Join the community to interact with other creek enthusiasts</p>
                    <Link href={`/login?ref=${encodeURIComponent(window.location.pathname)}`}>
                      <Button>Sign In</Button>
                    </Link>
                  </div>
                  
                  {/* Blurred background content */}
                  <div className="opacity-20 pointer-events-none">
                    {isCommentsLoading ? (
                      <div className="space-y-3">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                      </div>
                    ) : comments?.length ? (
                      <div className="space-y-3 max-h-[400px] overflow-y-auto">
                        {comments.map((comment: CreekComment) => (
                          <div key={comment.id} className="bg-muted/50 p-3 rounded">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium text-sm">{comment.username || 'Anonymous'}</p>
                              </div>
                            </div>
                            <p className="mt-1 text-sm">Sample comment content</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-center text-muted-foreground py-4">No comments yet</p>
                    )}
                    
                    <div className="mt-4">
                      <div className="h-[80px] bg-muted rounded-md mb-2"></div>
                      <div className="h-10 bg-primary/30 rounded-md"></div>
                    </div>
                  </div>
                </div>
              ) : (
                // Regular logged in user view
                <>
                  {isCommentsLoading ? (
                    <div className="space-y-3">
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  ) : comments?.length ? (
                    <div className="space-y-3 max-h-[400px] overflow-y-auto">
                      {comments.map((comment: CreekComment) => (
                        <div key={comment.id} className="bg-muted/50 p-3 rounded">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium text-sm">{comment.username || 'Anonymous'}</p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(comment.createdAt).toLocaleString()}
                              </p>
                            </div>
                            {/* Only show delete button for user's own comments when logged in */}
                            {comment.isOwnComment && (
                              <Button 
                                variant="ghost" 
                                size="sm"
                                className="h-7 px-2"
                                onClick={() => {
                                  if (window.confirm('Are you sure you want to delete this comment?')) {
                                    deleteComment.mutate({ commentId: comment.id, creekId: creek.id }, {
                                      onSuccess: () => {
                                        toast({
                                          title: 'Comment deleted',
                                          description: 'Your comment has been removed',
                                        });
                                      },
                                      onError: () => {
                                        toast({
                                          title: 'Error',
                                          description: 'Failed to delete comment',
                                          variant: 'destructive',
                                        });
                                      }
                                    });
                                  }
                                }}
                              >
                                Delete
                              </Button>
                            )}
                          </div>
                          <p className="mt-1 text-sm">{comment.content}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-4">No comments yet</p>
                  )}
                  
                  <form onSubmit={handleCommentSubmit} className="mt-4">
                    <Textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Add a comment..."
                      className="mb-2"
                    />
                    <Button 
                      type="submit" 
                      className="w-full"
                      disabled={!comment.trim() || addComment.isPending}
                    >
                      {addComment.isPending ? 'Posting...' : 'Post Comment'}
                    </Button>
                  </form>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}