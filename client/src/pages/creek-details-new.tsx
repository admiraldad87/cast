import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useLocation, useRoute } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useCreek, useCreekBySlug, useRefreshCreekData } from '@/hooks/use-creeks';
import { useCreekFavorite, useToggleFavorite } from '@/hooks/use-creek-favorites';
import { useCreekComments, useAddComment, useDeleteComment } from '@/hooks/use-creek-comments';
import { useQueryClient } from '@tanstack/react-query';
import { Heart, MessageCircle, ArrowLeft, RefreshCw, ExternalLink, LogIn, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import USGSChart from '@/components/creeks/usgs-chart';
import CreekWeatherIcon from '@/components/creeks/creek-weather-icon';
import CreekCalculations from '@/components/creeks/creek-calculations';
import CreekLoading from '@/components/creeks/creek-loading';
import CreekReportList from '@/components/creeks/creek-report-list';
import CreekReportForm from '@/components/creeks/creek-report-form';
import WeatherAlertBar from '@/components/weather/weather-alert-bar';
import { StrikeTimeButton } from '@/components/striketime-button';
import HourlyWeatherDisplay from '@/components/weather/hourly-weather-display';
import { useUser } from '@/hooks/use-user';
import { useNWSWeather, useWeatherAlerts } from '@/hooks/use-nws-weather';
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

/**
 * This is the new implementation of the Creek Details page that strictly follows
 * the React Hooks rules to avoid the "rendered fewer hooks than expected" error.
 */
export default function CreekDetailsNewPage() {
  // Get URL parameters for both old and new routing patterns
  const [, params] = useRoute('/creek/:state/:name');
  const [, legacyParams] = useRoute('/creek/:id');
  
  // Calculate initial values
  const initialCreekId = useMemo(() => {
    if (legacyParams?.id) {
      return parseInt(legacyParams.id);
    }
    return null;
  }, [legacyParams?.id]);
  
  const lookupBySlug = useMemo(() => {
    return !!(params?.state && params?.name);
  }, [params?.state, params?.name]);
  
  // State hooks
  const [comment, setComment] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showError, setShowError] = useState(false);
  const [resolvedCreekId, setResolvedCreekId] = useState<number | null>(initialCreekId);
  const [isCommentsModalOpen, setIsCommentsModalOpen] = useState(false);
  const [isReportsModalOpen, setIsReportsModalOpen] = useState(false);
  const [forceDataRefresh, setForceDataRefresh] = useState(true); // Force refresh on direct page access
  
  // Mobile accordion state - controls which sections are expanded on mobile
  const [mobileAccordion, setMobileAccordion] = useState({
    basicInfo: true, // Keep basic info expanded by default
    waterData: false,
    charts: false,
    fishability: false,
    weather: true // Weather alerts always visible on mobile, so keep weather section open
  });
  
  // Toast hook
  const { toast } = useToast();
  
  // Helper function to toggle mobile accordion sections
  const toggleAccordionSection = (section: keyof typeof mobileAccordion) => {
    setMobileAccordion(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };
  
  // Mobile accordion wrapper component
  const MobileAccordionSection = ({ 
    sectionKey, 
    title, 
    children, 
    defaultOpen = false 
  }: { 
    sectionKey: keyof typeof mobileAccordion; 
    title: string; 
    children: React.ReactNode; 
    defaultOpen?: boolean;
  }) => {
    const isOpen = mobileAccordion[sectionKey];
    
    return (
      <div className="md:hidden">
        <Collapsible open={isOpen} onOpenChange={() => toggleAccordionSection(sectionKey)}>
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-between p-4 h-auto font-medium text-left bg-muted/30 hover:bg-muted/50 rounded-lg mb-2"
            >
              <span>{title}</span>
              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-4 mb-6">
            {children}
          </CollapsibleContent>
        </Collapsible>

      </div>
    );
  };
  
  // Effect to resolve creek ID from slug and force refresh on direct access
  useEffect(() => {
    if (lookupBySlug && params?.state && params?.name) {
      fetch(`/api/creeks/lookup/${params.state}/${params.name}`)
        .then(res => res.json())
        .then(data => {
          if (data.creekId) {
            setResolvedCreekId(data.creekId);
            // Force refresh when accessing directly via URL
            setForceDataRefresh(true);
          } else {
            setShowError(true);
            toast({
              title: "Creek not found",
              description: "The requested creek could not be found.",
              variant: "destructive",
            });
          }
        })
        .catch(error => {
          console.error('Error looking up creek:', error);
          setShowError(true);
          toast({
            title: "Error loading creek",
            description: "Failed to load creek information.",
            variant: "destructive",
          });
        });
    }
    
    // For direct ID access, also force refresh
    if (initialCreekId) {
      setForceDataRefresh(true);
    }
  }, [lookupBySlug, params?.state, params?.name, initialCreekId, toast]);
  
  // Get user data
  const { user, isLoggedIn } = useUser();
  
  // Navigation
  const [, setLocation] = useLocation();
  
  // Query client for cache management
  const queryClient = useQueryClient();
  
  // Calculate the final creek ID to use
  const finalCreekId = useMemo(() => {
    return resolvedCreekId || initialCreekId;
  }, [resolvedCreekId, initialCreekId]);
  
  // Force creek data refresh on initial page load (direct access)
  useEffect(() => {
    const hasDirectAccess = !document.referrer.includes(window.location.hostname);
    
    if ((hasDirectAccess || forceDataRefresh) && finalCreekId) {
      // Invalidate all creek-related queries to force fresh data
      queryClient.removeQueries({ 
        queryKey: ['/api/creeks', finalCreekId]
      });
      queryClient.removeQueries({ 
        queryKey: ['/api/admin/creeks', finalCreekId]
      });
      
      console.log('Direct creek page access detected - forcing data refresh for creek:', finalCreekId);
      
      // Reset force refresh after a brief delay to allow data to load
      setTimeout(() => {
        setForceDataRefresh(false);
      }, 2000);
    }
  }, [finalCreekId, forceDataRefresh, queryClient]);
  
  // Always fetch creek data - this is critical
  const { 
    data: creek, 
    isLoading: isCreekLoading, 
    error: creekError,
    refetch: refetchCreek
  } = useCreek(
    finalCreekId || 0, // Always provide a valid number to avoid hook errors
    false,
    forceDataRefresh // Force refresh to get latest data on direct access
  );
  
  // Always fetch favorite status - even if user isn't logged in
  // but use a different userId parameter based on authentication
  const { 
    data: favoriteStatus, 
    isLoading: isFavoriteLoading 
  } = useCreekFavorite(
    finalCreekId || 0, 
    isLoggedIn ? user?.id : undefined
  );
  
  // Initialize mutation hooks
  const toggleFavorite = useToggleFavorite();
  
  // Always fetch comments for the creek
  const { 
    data: comments, 
    isLoading: isCommentsLoading, 
    error: commentsError 
  } = useCreekComments(finalCreekId || 0); // Always provide a valid creek ID
  
  // Initialize comment mutation hooks
  const addComment = useAddComment();
  const deleteComment = useDeleteComment();
  
  // Creek data refresh hook
  const refreshCreekData = useRefreshCreekData();
  
  // Weather data hook - only fetch if we have creek coordinates
  const { 
    data: weatherData, 
    isLoading: isWeatherLoading, 
    error: weatherError 
  } = useNWSWeather(
    creek?.latitude ? parseFloat(creek.latitude) : 0,
    creek?.longitude ? parseFloat(creek.longitude) : 0,
    72 // 3 days
  );
  
  // Separate weather alerts hook for better reliability
  const { 
    data: alertsData, 
    isLoading: isAlertsLoading 
  } = useWeatherAlerts(
    creek?.latitude ? parseFloat(creek.latitude) : 0,
    creek?.longitude ? parseFloat(creek.longitude) : 0
  );
  
  // Debug weather data
  console.log('Weather data debug:', {
    hasWeatherData: !!weatherData,
    isWeatherLoading,
    weatherError,
    hasCreekCoords: !!(creek?.latitude && creek?.longitude),
    weatherDataStructure: weatherData ? Object.keys(weatherData) : [],
    forecastLength: weatherData?.data?.forecast?.length || 0,
    alertsLength: weatherData?.data?.alerts?.length || 0,
    separateAlertsLength: alertsData?.alerts?.length || 0,
    hasAlertsData: !!alertsData,
    isAlertsLoading,
    rawWeatherData: weatherData,
    rawAlertsData: alertsData
  });
  
  // Effect to delay showing error state - only runs on specific deps changes
  useEffect(() => {
    let errorTimer: NodeJS.Timeout;
    
    if ((creekError || !creek) && !isCreekLoading) {
      errorTimer = setTimeout(() => {
        setShowError(true);
      }, 5000); // Wait 5 seconds before showing error
    } else {
      setShowError(false);
    }
    
    return () => {
      if (errorTimer) clearTimeout(errorTimer);
    };
  }, [creekError, creek, isCreekLoading]);
  
  // Handle toggling creek favorite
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
  
  // Handle comment submission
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
  
  // Handle comment deletion
  const handleDeleteComment = (commentId: number) => {
    if (!creek) return;
    
    deleteComment.mutate(
      { 
        commentId,
        creekId: creek.id
      },
      {
        onSuccess: () => {
          toast({
            title: 'Comment deleted',
            description: 'Your comment has been deleted',
          });
        },
        onError: () => {
          toast({
            title: 'Error',
            description: 'Failed to delete comment',
            variant: 'destructive',
          });
        }
      }
    );
  };
  
  // Handle refresh creek data
  const handleRefreshData = () => {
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

  // Loading state - show a nice loading UI while we wait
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
          minimumLoadTime={2000} // Ensure loading shows for at least 2 seconds
        />
      </div>
    );
  }
  
  // Error state with delay - only show after loading is complete and error timer has elapsed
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
  
  // Waiting state - show loading while waiting for error timer to elapse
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
  
  // If we have creek data, render the full UI
  // We know creek is defined at this point
  return creek && (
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
            </div>
            
            <div className="flex items-center gap-2 mt-1">
              {creek.county && (
                <Badge variant="outline">
                  {creek.county.countyName}, {creek.county.stateName}
                </Badge>
              )}
              {creek.baselineFlow && parseFloat(String(creek.baselineFlow)) > 0 && (
                <Badge variant="secondary">
                  Baseline Flow: {parseFloat(String(creek.baselineFlow)).toFixed(1)} cfs
                </Badge>
              )}
              {creek.baselineDepth && parseFloat(String(creek.baselineDepth)) > 0 && (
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
              onClick={handleRefreshData}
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
      
      {/* Weather Alerts - Full Width Bar (only show if there are alerts) */}
      {weatherData?.data?.alerts && weatherData.data.alerts.length > 0 && (
        <div className="mb-6">
          <WeatherAlertBar alerts={weatherData.data.alerts} />
        </div>
      )}
      
      {/* Modal Action Buttons above charts */}
      <div className="flex gap-3 mb-6">
        <StrikeTimeButton 
          creekId={creek.id} 
          creekName={creek.name}
          className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white border-none"
        />
        
        <Dialog open={isCommentsModalOpen} onOpenChange={setIsCommentsModalOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              Comments
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Creek Comments</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {isCommentsLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : comments && comments.length > 0 ? (
                <div className="space-y-4">
                  {comments.map((comment: CreekComment) => (
                    <Card key={comment.id} className="bg-muted/50">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="font-medium">{comment.username || 'Anonymous'}</div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(comment.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <p className="text-sm mt-2">{comment.content}</p>
                        
                        {comment.isOwnComment && (
                          <div className="mt-2 flex justify-end">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleDeleteComment(comment.id)}
                              disabled={deleteComment.isPending}
                              className="text-xs h-6 text-muted-foreground hover:text-destructive"
                            >
                              Delete
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <p>No comments yet.</p>
                  <p className="text-sm mt-2">Be the first to comment!</p>
                </div>
              )}
              
              <div className="mt-6">
                <form onSubmit={handleCommentSubmit}>
                  <div className="space-y-4">
                    <Textarea 
                      placeholder="Add a comment..." 
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="min-h-[100px]"
                    />
                    
                    {isLoggedIn ? (
                      <Button 
                        type="submit" 
                        disabled={!comment.trim() || addComment.isPending}
                        className="w-full"
                      >
                        {addComment.isPending ? 'Posting...' : 'Post Comment'}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          const currentPath = window.location.pathname;
                          setLocation(`/login?ref=${encodeURIComponent(currentPath)}`);
                        }}
                        className="w-full"
                      >
                        <LogIn className="h-4 w-4 mr-2" />
                        Login to Comment
                      </Button>
                    )}
                  </div>
                </form>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isReportsModalOpen} onOpenChange={setIsReportsModalOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Creek Report
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Creek Reports</DialogTitle>
            </DialogHeader>
            {creek && (
              <div className="space-y-6">
                {/* Recent Reports List */}
                <div className="mb-6">
                  <h3 className="text-lg font-medium mb-4">Recent Creek Reports</h3>
                  <CreekReportList creekId={creek.id} />
                </div>
                
                {/* Submit New Report Section */}
                <div>
                  <h3 className="text-lg font-medium mb-4">Submit a Creek Report</h3>
                  {isLoggedIn ? (
                    <CreekReportForm 
                      creekId={creek.id} 
                      onSuccess={() => {
                        toast({
                          title: "Report Submitted",
                          description: "Your creek report has been submitted and is pending review."
                        });
                        setIsReportsModalOpen(false);
                      }}
                    />
                  ) : (
                    <Card className="bg-muted/30">
                      <CardContent className="py-6 text-center">
                        <p className="mb-4">You must be logged in to submit creek reports</p>
                        <Button
                          onClick={() => {
                            const currentPath = window.location.pathname;
                            setLocation(`/login?ref=${encodeURIComponent(currentPath)}`);
                          }}
                        >
                          <LogIn className="h-4 w-4 mr-2" />
                          Login to Submit Report
                        </Button>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Mobile Accordion Layout */}
      <div className="md:hidden space-y-4">
        {/* Weather Alerts Section - Always visible at top on mobile */}
        {creek?.latitude && creek?.longitude && (
          <div className="mb-4">
            {!isAlertsLoading && alertsData?.alerts && alertsData.alerts.length > 0 ? (
              <div className="space-y-2">
                <WeatherAlertBar alerts={alertsData.alerts} />
              </div>
            ) : !isAlertsLoading ? (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm text-green-800 font-medium">
                    No weather alerts in the vicinity
                  </span>
                </div>
              </div>
            ) : null}
          </div>
        )}
        {/* Basic Info Section - Default Open */}
        <MobileAccordionSection 
          sectionKey="basicInfo" 
          title="📍 Basic Information" 
          defaultOpen={true}
        >
          <Card>
            <CardHeader>
              <CardTitle>{creek.name}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {creek.county?.countyName || creek.county}, {creek.county?.stateName || creek.state || 'OH'}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {creek.usgsId && (
                <div>
                  <h3 className="font-medium">USGS Station</h3>
                  <div className="text-sm text-muted-foreground">
                    <p>Station ID: {creek.usgsId}</p>
                    {creek.metadata?.value?.sourceInfo?.siteName && (
                      <p>Site Name: {creek.metadata.value.sourceInfo.siteName}</p>
                    )}
                  </div>
                </div>
              )}
              
              {creek.latitude && creek.longitude && (
                <div>
                  <h3 className="font-medium">Location</h3>
                  <div className="text-sm text-muted-foreground mb-2">
                    {parseFloat(creek.latitude).toFixed(4)}°N, {parseFloat(creek.longitude).toFixed(4)}°W
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => {
                      const lat = parseFloat(creek.latitude);
                      const lng = parseFloat(creek.longitude);
                      const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
                      window.open(googleMapsUrl, '_blank');
                    }}
                  >
                    <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    View on Google Maps
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </MobileAccordionSection>

        {/* Water Data Section */}
        <MobileAccordionSection 
          sectionKey="waterData" 
          title="💧 Current Water Conditions"
        >
          <div className="space-y-4">
            {/* Get current values from latest time series data */}
            {(() => {
              const timeSeries = creek.metadata?.value?.timeSeries;
              let currentDepth = null;
              let currentFlow = null;
              
              if (timeSeries && Array.isArray(timeSeries)) {
                timeSeries.forEach((series: any) => {
                  const paramCode = series?.variable?.variableCode?.[0]?.value;
                  const values = series?.values?.[0]?.value;
                  
                  if (values && values.length > 0) {
                    const latestValue = values[values.length - 1];
                    const value = parseFloat(latestValue.value);
                    
                    if (paramCode === '00065' && !isNaN(value)) {
                      currentDepth = value;
                    } else if (paramCode === '00060' && !isNaN(value)) {
                      currentFlow = value;
                    }
                  }
                });
              }
              
              // Calculate baseline comparison
              const baselineDepth = creek.baselineDepth ? parseFloat(creek.baselineDepth) : null;
              const baselineFlow = creek.baselineFlow ? parseFloat(creek.baselineFlow) : null;
              
              const depthPercentage = currentDepth && baselineDepth ? 
                Math.round((currentDepth / baselineDepth) * 100) : null;
              const flowPercentage = currentFlow && baselineFlow ? 
                Math.round((currentFlow / baselineFlow) * 100) : null;
              
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-600">
                            {currentDepth ? `${currentDepth.toFixed(2)} ft` : 'N/A'}
                          </div>
                          <div className="text-sm text-muted-foreground">Current Depth</div>
                          {depthPercentage && (
                            <div className="text-xs text-muted-foreground mt-1">
                              {depthPercentage}% of baseline
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">
                            {currentFlow ? `${currentFlow.toFixed(1)} cfs` : 'N/A'}
                          </div>
                          <div className="text-sm text-muted-foreground">Current Flow</div>
                          {flowPercentage && (
                            <div className="text-xs text-muted-foreground mt-1">
                              {flowPercentage}% of baseline
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                  
                  {/* Baseline Information */}
                  {(baselineDepth || baselineFlow) && (
                    <Card className="bg-muted/20">
                      <CardContent className="pt-4">
                        <h4 className="font-medium text-sm mb-2">Baseline Conditions</h4>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          {baselineDepth && (
                            <div>
                              <span className="text-muted-foreground">Normal Depth:</span>
                              <div className="font-medium">{baselineDepth.toFixed(1)} ft</div>
                            </div>
                          )}
                          {baselineFlow && (
                            <div>
                              <span className="text-muted-foreground">Normal Flow:</span>
                              <div className="font-medium">{baselineFlow.toFixed(0)} cfs</div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              );
            })()}
          </div>
        </MobileAccordionSection>

        {/* Charts Section */}
        <MobileAccordionSection 
          sectionKey="charts" 
          title="📊 Historical Charts"
        >
          {creek.metadata?.value?.timeSeries ? (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Creek Depth Chart</CardTitle>
                </CardHeader>
                <CardContent>
                  <USGSChart
                    creekId={creek.id}
                    usgsId={creek.usgsId}
                    timeSeries={creek.metadata.value.timeSeries}
                    parameterCode="00065"
                    title="Creek Depth"
                    yAxisLabel="Gage Height (ft)"
                    color="#3b82f6"
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Creek Flow Chart</CardTitle>
                </CardHeader>
                <CardContent>
                  <USGSChart
                    creekId={creek.id}
                    usgsId={creek.usgsId}
                    timeSeries={creek.metadata.value.timeSeries}
                    parameterCode="00060"
                    title="Creek Flow"
                    yAxisLabel="Discharge (cfs)"
                    color="#10b981"
                  />
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 bg-muted/30 rounded-md">
              <p className="text-lg text-muted-foreground">No time series data available</p>
            </div>
          )}
        </MobileAccordionSection>

        {/* Fishability Section */}
        <MobileAccordionSection 
          sectionKey="fishability" 
          title="🎣 Fishing Conditions"
        >
          <CreekCalculations creek={creek} />
        </MobileAccordionSection>

        {/* Weather Section */}
        {weatherData?.data?.forecast && Array.isArray(weatherData.data.forecast) && weatherData.data.forecast.length > 0 && creek?.latitude && creek?.longitude && (
          <MobileAccordionSection 
            sectionKey="weather" 
            title="🌤️ 3-Day Weather Forecast"
          >
            <HourlyWeatherDisplay 
              forecast={weatherData.data.forecast}
              location={{
                latitude: parseFloat(creek.latitude),
                longitude: parseFloat(creek.longitude)
              }}
            />
          </MobileAccordionSection>
        )}


        
        {/* Mobile Help Text */}
        <div className="text-xs text-muted-foreground text-center p-4 bg-muted/20 rounded-lg border">
          <p>💡 Tap section headers above to expand the information you need</p>
        </div>
      </div>

      {/* Desktop Layout */}
      <div className="hidden md:grid grid-cols-1 lg:grid-cols-3 gap-6">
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
          
          {/* Weather Alert Bar - Above weather forecast */}
          {creek?.latitude && creek?.longitude && (
            <div className="mt-8">
              {!isAlertsLoading && alertsData?.alerts && alertsData.alerts.length > 0 ? (
                <div className="space-y-2 mb-6">
                  <WeatherAlertBar alerts={alertsData.alerts} />
                </div>
              ) : !isAlertsLoading ? (
                <div className="mb-6 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-green-800 font-medium">
                      No weather alerts in the vicinity
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* Weather Forecast Section - Under charts on desktop */}
          {weatherData?.data?.forecast && Array.isArray(weatherData.data.forecast) && weatherData.data.forecast.length > 0 && creek?.latitude && creek?.longitude && (
            <div>
              <HourlyWeatherDisplay 
                forecast={weatherData.data.forecast}
                location={{
                  latitude: parseFloat(creek.latitude),
                  longitude: parseFloat(creek.longitude)
                }}
              />
            </div>
          )}
        </div>
        
        <div className="lg:col-span-1">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Creek Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-medium">USGS Information</h3>
                <div className="text-sm text-muted-foreground">
                  <p>Site Number: {creek.usgsId}</p>
                  {creek.metadata?.value?.sourceInfo?.siteCode?.[0]?.value && (
                    <p>Site Code: {creek.metadata.value.sourceInfo.siteCode[0].value}</p>
                  )}
                  {creek.metadata?.value?.sourceInfo?.siteName && (
                    <p>Site Name: {creek.metadata.value.sourceInfo.siteName}</p>
                  )}
                </div>
              </div>
              
              {creek.metadata?.value?.variable && (
                <div>
                  <h3 className="font-medium">Latest Readings</h3>
                  <div className="text-sm text-muted-foreground space-y-2">
                    {creek.metadata.value.timeSeries?.map((series: any) => {
                      const paramCode = series?.variable?.variableCode?.[0]?.value;
                      const valueNode = series?.values?.[0]?.value?.[0];
                      
                      if (!paramCode || !valueNode) return null;
                      
                      let label = '';
                      let unit = '';
                      
                      if (paramCode === '00065') {
                        label = 'Depth';
                        unit = 'ft';
                      } else if (paramCode === '00060') {
                        label = 'Flow';
                        unit = 'cfs';
                      } else {
                        return null;
                      }
                      
                      const value = parseFloat(valueNode.value).toFixed(2);
                      const date = new Date(valueNode.dateTime).toLocaleString();
                      
                      return (
                        <div key={paramCode}>
                          <p>
                            {label}: <span className="font-semibold">{value} {unit}</span>
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Last updated: {date}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              
              {/* Current Measurements Section */}
              <div>
                <h3 className="font-medium">Current Measurements</h3>
                <div className="text-sm text-muted-foreground space-y-3">
                  {/* Extract depth and flow values */}
                  {(() => {
                    // Find the depth series
                    const depthSeries = creek.metadata?.value?.timeSeries?.find((series: any) => 
                      series?.variable?.variableCode?.[0]?.value === '00065'
                    );
                    
                    // Find the flow series
                    const flowSeries = creek.metadata?.value?.timeSeries?.find((series: any) => 
                      series?.variable?.variableCode?.[0]?.value === '00060'
                    );
                    
                    // Extract current values with better error handling
                    const currentDepth = depthSeries?.values?.[0]?.value?.[0]?.value
                      ? parseFloat(depthSeries.values[0].value[0].value)
                      : null;
                    
                    const currentFlow = flowSeries?.values?.[0]?.value?.[0]?.value
                      ? parseFloat(flowSeries.values[0].value[0].value)
                      : null;
                    
                    const baselineDepth = creek.baselineDepth ? parseFloat(String(creek.baselineDepth)) : null;
                    const baselineFlow = creek.baselineFlow ? parseFloat(String(creek.baselineFlow)) : null;
                    
                    // Calculate depth percentage for status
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
                    const statusColors = {
                      high: 'text-blue-600',
                      normal: 'text-green-600', 
                      low: 'text-orange-600',
                      unknown: 'text-gray-500'
                    };
                    
                    // Return component with measurements
                    return (
                      <div className="space-y-3">
                        {/* Enhanced Depth Display */}
                        <div className="rounded-lg border bg-card p-4">
                          <div className="text-center">
                            <div className="text-xs font-medium text-muted-foreground mb-1">Current Creek Depth</div>
                            <div className={`text-3xl font-bold ${statusColors[depthStatus]}`}>
                              {currentDepth !== null ? `${currentDepth.toFixed(2)} ft` : 'No Data'}
                            </div>
                            {depthPercentage && (
                              <div className="text-sm font-medium mt-1">
                                <span className={statusColors[depthStatus]}>
                                  {depthPercentage}% of baseline
                                </span>
                                <span className="text-muted-foreground"> ({depthStatus})</span>
                              </div>
                            )}
                            
                            {/* Depth Status Badge */}
                            {depthStatus !== 'unknown' && (
                              <div className="mt-2">
                                <Badge 
                                  variant={depthStatus === 'normal' ? 'default' : depthStatus === 'high' ? 'secondary' : 'outline'}
                                  className={`${
                                    depthStatus === 'high' ? 'bg-blue-100 text-blue-800' :
                                    depthStatus === 'normal' ? 'bg-green-100 text-green-800' :
                                    'bg-orange-100 text-orange-800'
                                  }`}
                                >
                                  {depthStatus === 'high' ? '🌊 High Water' : 
                                   depthStatus === 'normal' ? '✓ Normal Level' : 
                                   '⚠️ Low Water'}
                                </Badge>
                              </div>
                            )}
                            

                          </div>
                        </div>
                        
                        {/* Detailed Measurements Grid */}
                        <div className="space-y-3 rounded-md bg-muted/30 p-3">
                          <div className="text-xs font-medium text-muted-foreground border-b pb-1">Creek Measurements</div>
                          
                          <div className="grid grid-cols-2 gap-3">
                            <div className="text-center p-2 bg-white rounded border">
                              <div className="font-medium text-xs text-muted-foreground">Current Depth</div>
                              <div className={`text-lg font-bold ${statusColors[depthStatus]}`}>
                                {currentDepth !== null ? currentDepth.toFixed(2) : 'N/A'} ft
                              </div>
                              {currentDepth && baselineDepth && (
                                <div className="text-xs text-muted-foreground">
                                  {currentDepth > baselineDepth ? '↑' : currentDepth < baselineDepth ? '↓' : '='} 
                                  {Math.abs(currentDepth - baselineDepth).toFixed(2)} ft
                                </div>
                              )}
                            </div>
                            <div className="text-center p-2 bg-white rounded border">
                              <div className="font-medium text-xs text-muted-foreground">Baseline Depth</div>
                              <div className="text-lg font-bold text-gray-600">
                                {baselineDepth !== null ? baselineDepth.toFixed(2) : 'N/A'} ft
                              </div>
                              <div className="text-xs text-muted-foreground">Normal level</div>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3">
                            <div className="text-center p-2 bg-white rounded border">
                              <div className="font-medium text-xs text-muted-foreground">Current Flow</div>
                              <div className="text-lg font-bold text-emerald-600">
                                {currentFlow !== null ? currentFlow.toFixed(1) : 'N/A'} cfs
                              </div>
                              {currentFlow && baselineFlow && (
                                <div className="text-xs text-muted-foreground">
                                  {Math.round((currentFlow / baselineFlow) * 100)}% of baseline
                                </div>
                              )}
                            </div>
                            <div className="text-center p-2 bg-white rounded border">
                              <div className="font-medium text-xs text-muted-foreground">Baseline Flow</div>
                              <div className="text-lg font-bold text-gray-600">
                                {baselineFlow !== null ? baselineFlow.toFixed(1) : 'N/A'} cfs
                              </div>
                              <div className="text-xs text-muted-foreground">Normal flow</div>
                            </div>
                          </div>
                          
                          {/* Depth Trend Analysis */}
                          {(() => {
                            // Get recent depth readings from time series for trend analysis
                            const depthSeries = creek.metadata?.value?.timeSeries?.find((series: any) => 
                              series?.variable?.variableCode?.[0]?.value === '00065'
                            );
                            
                            if (depthSeries?.values?.[0]?.value && depthSeries.values[0].value.length > 1) {
                              const recentReadings = depthSeries.values[0].value.slice(0, 5);
                              const trend = recentReadings.length >= 2 ? 
                                (parseFloat(recentReadings[0].value) - parseFloat(recentReadings[recentReadings.length - 1].value)) : 0;
                              
                              return (
                                <div className="mt-3 p-2 bg-blue-50 rounded border">
                                  <div className="text-xs font-medium text-blue-900 mb-1">24-Hour Trend</div>
                                  <div className="flex items-center gap-1">
                                    <span className={`text-sm font-medium ${
                                      trend > 0.1 ? 'text-blue-600' : 
                                      trend < -0.1 ? 'text-orange-600' : 
                                      'text-green-600'
                                    }`}>
                                      {trend > 0.1 ? '📈 Rising' : 
                                       trend < -0.1 ? '📉 Falling' : 
                                       '➡️ Stable'}
                                    </span>
                                    {Math.abs(trend) > 0.05 && (
                                      <span className="text-xs text-muted-foreground">
                                        ({trend > 0 ? '+' : ''}{trend.toFixed(2)} ft)
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          })()}
                          
                          {/* Last Updated Info */}
                          {creek.lastUpdated && (
                            <div className="text-xs text-muted-foreground pt-2 border-t">
                              Last updated: {new Date(creek.lastUpdated).toLocaleString()}
                              <br />
                              <span className="text-xs text-blue-600">
                                Data refreshes hourly from USGS
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Fishability Component */}
          <CreekCalculations creek={creek} />
        </div>
      </div>
      
      {/* Debug info for weather data */}
      {isWeatherLoading && creek?.latitude && creek?.longitude && (
        <div className="mt-8">
          <div className="text-center p-4 bg-muted rounded-lg">
            <p className="text-muted-foreground">Loading 3-day weather forecast...</p>
          </div>
        </div>
      )}
      
      {weatherError && creek?.latitude && creek?.longitude && (
        <div className="mt-8">
          <div className="text-center p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600">Unable to load weather forecast. Please try again later.</p>
          </div>
        </div>
      )}
    </div>
  );
}