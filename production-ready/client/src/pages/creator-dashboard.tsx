import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-user";
import { useProfile } from "@/hooks/use-profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, subDays } from "date-fns";
import {
  Users,
  Heart,
  MessageCircle,
  Eye,
  TrendingUp,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Share2,
  Clock,
  Edit,
  Video,
  Star,
} from "lucide-react";
import type { Creator, Cast } from "@db/schema";
import { SiYoutube, SiTiktok, SiInstagram, SiFacebook } from "react-icons/si";
import { BsTwitterX } from "react-icons/bs";

export default function CreatorDashboard() {
  const { id } = useParams();
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const { user, isLoading: userLoading } = useUser();
  const { profile, isLoading: profileLoading } = useProfile();
  const [activeTab, setActiveTab] = useState("overview");
  const [timeRange, setTimeRange] = useState("last7days");
  
  // Get creator ID from URL or user profile
  const creatorId = id || (profile ? profile.id : null);
  
  // Redirect to homepage if no creator ID and no profile
  useEffect(() => {
    if (!userLoading && !profileLoading && !creatorId) {
      toast({
        title: "Error",
        description: "You don't have a creator page to manage",
        variant: "destructive",
      });
      navigate("/");
    }
  }, [userLoading, profileLoading, creatorId, navigate, toast]);

  // Fetch creator details
  const {
    data: creator,
    isLoading: creatorLoading,
    error: creatorError,
  } = useQuery<Creator>({
    queryKey: [`/api/creators/${creatorId}`],
    enabled: !!creatorId,
  });
  
  // Fetch creator casts
  const { data: creatorCasts, isLoading: castsLoading } = useQuery<Cast[]>({
    queryKey: [`/api/creators/${creatorId}/casts`],
    enabled: !!creatorId,
  });
  
  // Analytics data for charts
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery<any>({
    queryKey: [`/api/creators/${creatorId}/analytics`, { timeRange }],
    enabled: !!creatorId,
  });
  
  // Check if user is authorized to view this page (only after creator data is loaded)
  const isAuthorized = 
    !userLoading && 
    (user && typeof user === 'object' && 'isAdmin' in user && user.isAdmin === true || 
    (creator && user && typeof user === 'object' && creator.userId === user.id));
  
  // Redirect if not authorized
  useEffect(() => {
    if (!userLoading && !profileLoading && !creatorLoading && creator && !isAuthorized && creatorId) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to view this creator's dashboard",
        variant: "destructive",
      });
      navigate("/");
    }
  }, [isAuthorized, userLoading, profileLoading, creatorLoading, creator, creatorId, navigate, toast]);

  if (userLoading || profileLoading || creatorLoading) {
    return (
      <div className="container py-8">
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
        </div>
      </div>
    );
  }

  if (creatorError || !creator) {
    return (
      <div className="container py-8">
        <div className="bg-destructive/10 p-4 rounded-md text-destructive">
          <p>Creator not found or error loading creator details.</p>
        </div>
      </div>
    );
  }

  // Calculate basic stats
  const totalCasts = creatorCasts?.length || 0;
  const totalViews = creatorCasts?.reduce((sum, cast) => sum + (cast.views || 0), 0) || 0;
  const totalLikes = creatorCasts?.reduce((sum, cast) => sum + (cast.likes || 0), 0) || 0;
  // Calculate total click-throughs
  const totalClickThroughs = creatorCasts?.reduce((sum, cast) => sum + (cast.clickThroughs || 0), 0) || 0;
  // Some casts might not have a comment count field yet
  const totalComments = creatorCasts?.reduce((sum, cast) => {
    // Use an estimated comment count if the actual count is not available
    // @ts-ignore - Cast may have commentCount field added dynamically
    const comments = cast.commentCount || 0;
    return sum + comments;
  }, 0) || 0;
  const totalFollowers = creator.followers || 0;

  const avgViewsPerCast = totalCasts ? Math.round(totalViews / totalCasts) : 0;
  const avgLikesPerCast = totalCasts ? Math.round(totalLikes / totalCasts) : 0;
  const avgCommentsPerCast = totalCasts ? Math.round(totalComments / totalCasts) : 0;
  const avgClickThroughsPerCast = totalCasts ? Math.round(totalClickThroughs / totalCasts) : 0;
  
  // Calculate click-through rate (CTR)
  const clickThroughRate = totalViews > 0 ? Math.round((totalClickThroughs / totalViews) * 100) : 0;
  
  // Content quality score
  const qualityScore = creator.content_quality_score || 0;
  
  // Placeholder analytics data (will come from backend)
  const recentAnalytics = analyticsData || {
    viewsGrowth: 12.5,
    likesGrowth: 8.3,
    followersGrowth: 5.2,
    engagementRate: 4.7,
    viewsHistory: Array(7).fill(0).map((_, i) => ({ date: format(subDays(new Date(), 6 - i), 'MM/dd'), value: Math.floor(Math.random() * 100) + 50 })),
    likesHistory: Array(7).fill(0).map((_, i) => ({ date: format(subDays(new Date(), 6 - i), 'MM/dd'), value: Math.floor(Math.random() * 20) + 5 })),
    topPerformingCasts: creatorCasts?.sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 3) || [],
    viewsBySource: {
      "Search": 35,
      "Direct": 25, 
      "Social": 20,
      "Recommended": 15,
      "Other": 5
    }
  };

  return (
    <div className="container py-6 px-4 md:px-6">
      {/* Header with Creator Info */}
      <div className="flex flex-col md:flex-row gap-6 mb-8 items-start">
        <div className="flex flex-col md:flex-row gap-4 items-center md:items-start flex-1">
          {/* Avatar */}
          <Avatar className="w-20 h-20 border-4 border-background">
            <AvatarImage src={creator.avatarUrl || undefined} alt={creator.creator_channel_name || "Creator"} />
            <AvatarFallback>{creator.creator_channel_name?.[0]?.toUpperCase() || "C"}</AvatarFallback>
          </Avatar>
          
          {/* Info */}
          <div>
            <div className="flex flex-col md:flex-row md:items-center gap-2">
              <h1 className="text-2xl font-bold">{creator.creator_channel_name || "Creator Channel"}</h1>
              <Badge variant="outline" className="w-fit">
                {creator.creator_type ? (creator.creator_type.charAt(0).toUpperCase() + creator.creator_type.slice(1)) : "Mixed"} Fishing
              </Badge>
            </div>
            <p className="text-muted-foreground mt-1 mb-2">
              {creator.creator_channel_description || "No description available"}
            </p>
            
            {/* Social Media Links */}
            <div className="flex gap-3 flex-wrap">
              {creator.creator_channel_youtube && (
                <a href={creator.creator_channel_youtube} target="_blank" rel="noopener noreferrer" className="text-red-600 hover:opacity-80">
                  <SiYoutube className="w-5 h-5" />
                </a>
              )}
              {creator.creator_channel_tiktok && (
                <a href={creator.creator_channel_tiktok} target="_blank" rel="noopener noreferrer" className="text-black hover:opacity-80">
                  <SiTiktok className="w-5 h-5" />
                </a>
              )}
              {creator.creator_channel_instagram && (
                <a href={creator.creator_channel_instagram} target="_blank" rel="noopener noreferrer" className="text-pink-600 hover:opacity-80">
                  <SiInstagram className="w-5 h-5" />
                </a>
              )}
              {creator.creator_channel_facebook && (
                <a href={creator.creator_channel_facebook} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:opacity-80">
                  <SiFacebook className="w-5 h-5" />
                </a>
              )}
              {creator.creator_channel_x && (
                <a href={creator.creator_channel_x} target="_blank" rel="noopener noreferrer" className="text-gray-800 hover:opacity-80">
                  <BsTwitterX className="w-5 h-5" />
                </a>
              )}
            </div>
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 self-center md:self-start">
          <Button variant="outline" onClick={() => navigate(`/creator/${creatorId}`)}>
            View Public Page
          </Button>
          <Button onClick={() => navigate(`/edit-creator?id=${creatorId}`)}>
            <Edit className="w-4 h-4 mr-2" />
            Edit Profile
          </Button>
          <Button variant="outline" onClick={() => navigate(`/admin/featured-casts`)}>
            <Star className="w-4 h-4 mr-2" />
            Promotion Settings
          </Button>
        </div>
      </div>
      
      {/* Dashboard Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="flex justify-between items-center">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="audience">Audience</TabsTrigger>
            <TabsTrigger value="casts">Casts</TabsTrigger>
          </TabsList>
          
          {/* Time Range Selector */}
          <div className="hidden md:block">
            <TabsList>
              <TabsTrigger 
                value="last7days" 
                onClick={() => setTimeRange("last7days")}
                className={timeRange === "last7days" ? "bg-primary text-primary-foreground" : ""}
              >
                7 Days
              </TabsTrigger>
              <TabsTrigger 
                value="last30days" 
                onClick={() => setTimeRange("last30days")}
                className={timeRange === "last30days" ? "bg-primary text-primary-foreground" : ""}
              >
                30 Days
              </TabsTrigger>
              <TabsTrigger 
                value="last90days" 
                onClick={() => setTimeRange("last90days")}
                className={timeRange === "last90days" ? "bg-primary text-primary-foreground" : ""}
              >
                90 Days
              </TabsTrigger>
            </TabsList>
          </div>
        </div>
        
        {/* Overview Tab Content */}
        <TabsContent value="overview" className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Views</p>
                    <h3 className="text-2xl font-bold mt-1">{totalViews.toLocaleString()}</h3>
                  </div>
                  <div className="bg-primary/10 p-2 rounded-full">
                    <Eye className="h-5 w-5 text-primary" />
                  </div>
                </div>
                <div className="mt-3 flex items-center text-xs">
                  {recentAnalytics.viewsGrowth > 0 ? (
                    <>
                      <ArrowUpRight className="h-3 w-3 text-green-500 mr-1" />
                      <span className="text-green-500 font-medium">{recentAnalytics.viewsGrowth}%</span>
                    </>
                  ) : (
                    <>
                      <ArrowDownRight className="h-3 w-3 text-red-500 mr-1" />
                      <span className="text-red-500 font-medium">{Math.abs(recentAnalytics.viewsGrowth)}%</span>
                    </>
                  )}
                  <span className="text-muted-foreground ml-1">vs last period</span>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Likes</p>
                    <h3 className="text-2xl font-bold mt-1">{totalLikes.toLocaleString()}</h3>
                  </div>
                  <div className="bg-red-50 p-2 rounded-full dark:bg-red-900/20">
                    <Heart className="h-5 w-5 text-red-500" />
                  </div>
                </div>
                <div className="mt-3 flex items-center text-xs">
                  {recentAnalytics.likesGrowth > 0 ? (
                    <>
                      <ArrowUpRight className="h-3 w-3 text-green-500 mr-1" />
                      <span className="text-green-500 font-medium">{recentAnalytics.likesGrowth}%</span>
                    </>
                  ) : (
                    <>
                      <ArrowDownRight className="h-3 w-3 text-red-500 mr-1" />
                      <span className="text-red-500 font-medium">{Math.abs(recentAnalytics.likesGrowth)}%</span>
                    </>
                  )}
                  <span className="text-muted-foreground ml-1">vs last period</span>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Followers</p>
                    <h3 className="text-2xl font-bold mt-1">{totalFollowers.toLocaleString()}</h3>
                  </div>
                  <div className="bg-blue-50 p-2 rounded-full dark:bg-blue-900/20">
                    <Users className="h-5 w-5 text-blue-500" />
                  </div>
                </div>
                <div className="mt-3 flex items-center text-xs">
                  {recentAnalytics.followersGrowth > 0 ? (
                    <>
                      <ArrowUpRight className="h-3 w-3 text-green-500 mr-1" />
                      <span className="text-green-500 font-medium">{recentAnalytics.followersGrowth}%</span>
                    </>
                  ) : (
                    <>
                      <ArrowDownRight className="h-3 w-3 text-red-500 mr-1" />
                      <span className="text-red-500 font-medium">{Math.abs(recentAnalytics.followersGrowth)}%</span>
                    </>
                  )}
                  <span className="text-muted-foreground ml-1">vs last period</span>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Engagement Rate</p>
                    <h3 className="text-2xl font-bold mt-1">{recentAnalytics.engagementRate}%</h3>
                  </div>
                  <div className="bg-green-50 p-2 rounded-full dark:bg-green-900/20">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  </div>
                </div>
                <div className="mt-3 flex items-center text-xs">
                  <span className="text-muted-foreground">Likes, comments & shares</span>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Click-Through Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total Click-Throughs</p>
                    <h3 className="text-2xl font-bold mt-1">{totalClickThroughs.toLocaleString()}</h3>
                    <p className="text-xs text-muted-foreground mt-1">Viewers who clicked to watch content</p>
                  </div>
                  <div className="bg-amber-50 p-2 rounded-full dark:bg-amber-900/20">
                    <Share2 className="h-5 w-5 text-amber-500" />
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-xs font-medium">Average per cast: {avgClickThroughsPerCast.toLocaleString()}</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Click-Through Rate (CTR)</p>
                    <h3 className="text-2xl font-bold mt-1">{clickThroughRate}%</h3>
                    <p className="text-xs text-muted-foreground mt-1">Percentage of viewers who clicked through</p>
                  </div>
                  <div className="bg-indigo-50 p-2 rounded-full dark:bg-indigo-900/20">
                    <BarChart3 className="h-5 w-5 text-indigo-500" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="w-full bg-muted rounded-full h-2.5">
                    <div 
                      className="bg-indigo-500 h-2.5 rounded-full" 
                      style={{ width: `${Math.min(clickThroughRate, 100)}%` }}
                    ></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Content Quality Score */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Content Quality Score</CardTitle>
              <CardDescription>System-generated score based on engagement, consistency, and audience response</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Score: {qualityScore}/100</span>
                  <span className="text-sm font-medium">{
                    qualityScore >= 80 ? "Excellent" :
                    qualityScore >= 60 ? "Good" :
                    qualityScore >= 40 ? "Average" :
                    qualityScore >= 20 ? "Below Average" : "Poor"
                  }</span>
                </div>
                <Progress value={qualityScore} className="h-2" />
                <p className="text-sm text-muted-foreground mt-2">
                  This algorithmically-calculated score helps you understand how your content performs compared to similar creators.
                  Higher scores may lead to more visibility in the platform.
                </p>
              </div>
            </CardContent>
          </Card>
          
          {/* Top Performing Casts */}
          <Card>
            <CardHeader>
              <CardTitle>Top Performing Casts</CardTitle>
              <CardDescription>Your most viewed and engaged casts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentAnalytics.topPerformingCasts?.map((cast: Cast, index: number) => (
                  <div key={cast.id} className="flex items-start gap-4">
                    <div className="bg-muted aspect-video w-32 rounded-md overflow-hidden flex-shrink-0">
                      {cast.thumbnailUrl ? (
                        <img 
                          src={cast.thumbnailUrl} 
                          alt={cast.title} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-primary/10">
                          <Video className="h-6 w-6 text-primary" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium line-clamp-1">{cast.title}</h3>
                      <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          <span>{cast.views?.toLocaleString() || 0} views</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Share2 className="h-3.5 w-3.5 text-amber-500" />
                          <span>{cast.clickThroughs?.toLocaleString() || 0} clicks</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Heart className="h-3.5 w-3.5" />
                          <span>{cast.likes?.toLocaleString() || 0} likes</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageCircle className="h-3.5 w-3.5" />
                          {/* @ts-ignore - Cast may have commentCount field added dynamically */}
                          <span>{cast.commentCount?.toLocaleString() || 0} comments</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {recentAnalytics.topPerformingCasts?.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No casts available yet.</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Performance Tab Content */}
        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle>Performance Metrics</CardTitle>
              <CardDescription>Detailed stats and trends for your content</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <BarChart3 className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-1">Performance Analytics Coming Soon</h3>
                <p>Detailed performance metrics and charts will be available in a future update.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Audience Tab Content */}
        <TabsContent value="audience">
          <Card>
            <CardHeader>
              <CardTitle>Audience Insights</CardTitle>
              <CardDescription>Understand who's engaging with your content</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-1">Audience Insights Coming Soon</h3>
                <p>Detailed audience demographics and engagement stats will be available in a future update.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Casts Tab Content */}
        <TabsContent value="casts">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Your Casts</CardTitle>
                <CardDescription>Manage and track all your content</CardDescription>
              </div>
              <Button onClick={() => navigate("/create-cast")} className="self-start">
                Create New Cast
              </Button>
            </CardHeader>
            <CardContent>
              {creatorCasts && creatorCasts.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {creatorCasts.map((cast) => (
                    <div key={cast.id} className="flex p-4 border rounded-lg items-start gap-4 hover:bg-muted/50 transition-colors">
                      <div className="bg-muted aspect-video w-32 rounded-md overflow-hidden flex-shrink-0">
                        {cast.thumbnailUrl ? (
                          <img 
                            src={cast.thumbnailUrl} 
                            alt={cast.title} 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-primary/10">
                            <Video className="h-6 w-6 text-primary" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-medium mb-1">{cast.title}</h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                          {cast.description || "No description available"}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{cast.createdAt ? format(new Date(cast.createdAt), 'MMM d, yyyy') : 'Unknown date'}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" />
                            <span>{cast.views?.toLocaleString() || 0} views</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Share2 className="h-3.5 w-3.5 text-amber-500" />
                            <span>{cast.clickThroughs?.toLocaleString() || 0} clicks</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Heart className="h-3.5 w-3.5" />
                            <span>{cast.likes?.toLocaleString() || 0} likes</span>
                          </div>
                        </div>
                      </div>
                      <div>
                        <Button variant="ghost" size="sm" onClick={() => navigate(`/edit-cast/${cast.id}`)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Video className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
                  <h3 className="text-lg font-medium mb-1">No Casts Yet</h3>
                  <p className="mb-4">You haven't created any casts yet. Get started by creating your first cast.</p>
                  <Button onClick={() => navigate("/create-cast")}>
                    Create Your First Cast
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}