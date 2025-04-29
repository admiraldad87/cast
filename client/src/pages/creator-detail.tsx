import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import CreatorCastCard from "@/components/creators/creator-cast-card";
import { CelebrationAnimation } from "@/components/celebration-animation";
import { format, parseISO } from "date-fns";
import { 
  Eye, Heart, MessageCircle, Share2, Users, Star, TrendingUp, 
  Trophy, Clock, Calendar, Video, BarChart3, CheckCircle, BookmarkPlus 
} from "lucide-react";
// Extending the base types to handle null values properly
import type { Cast as BaseCast, Creator as BaseCreator } from "@db/schema";

// Type without extending BaseCast to avoid conflicts
interface Cast {
  id: number;
  likes: number | null;
  views: number | null;
  comments: number | null;
  thumbnailUrl: string | null;
  creatorId: number | null;
  url: string;
  description: string | null;
  title: string;
  createdAt: Date | null | string;
  userId: number | null;
  categoryId: number | null;
  tags: string[] | null;
  clickThroughs: number | null;
}

// Type without extending BaseCreator to avoid conflicts
interface Creator {
  id: number;
  followers: number;
  avatarUrl: string | null;
  admin_notes: string | null;
  userId: number | null;
  creator_type: string | null;
  content_quality_score: number | null;
  creator_channel_name: string;
  creator_channel_description: string | null;
  creator_channel_youtube: string | null;
  creator_channel_tiktok: string | null;
  creator_channel_instagram: string | null;
  creator_channel_facebook: string | null;
  creator_channel_x: string | null;
  createdAt: Date | null | string;
  last_review_date: Date | null;
  reviewed_by: number | null;
  internal_rating: number | null;
  username: string;
  owner: {
    username: string;
  } | null;
  verified?: boolean;
  verification_date?: Date | null;
}

interface CreatorStats {
  totalCasts: number;
  totalLikes: number; 
  totalShares: number;
  timesCollected: number;
}

const CreatorDetailPage = () => {
  const params = useParams();
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("casts");
  const [isCelebrating, setIsCelebrating] = useState(false);
  
  // Extract id or username from params
  const id = params.id;
  const username = params.username;
  
  // For API requests, we need to format appropriately:
  // 1. For numeric IDs, use as-is
  // 2. For usernames, prepend @ symbol and encode to handle spaces and special characters
  const creatorIdentifier = username ? `@${encodeURIComponent(username)}` : id;

  // Get current user data to check authentication
  const { data: user } = useQuery({
    queryKey: ["/api/user"],
  }) as { data: any };

  // Fetch creator details
  const {
    data: creator,
    isLoading: creatorLoading,
    error: creatorError,
  } = useQuery<Creator>({
    queryKey: [`/api/creators/${creatorIdentifier}`],
    enabled: !!(id || username),
  });

  // Fetch creator casts
  const { data: creatorCasts, isLoading: castsLoading } = useQuery<Cast[]>({
    queryKey: [`/api/creators/${creatorIdentifier}/casts`],
    enabled: !!(id || username) && !!creator,
  });

  // Fetch creator comments
  const { data: comments } = useQuery<any[]>({
    queryKey: [`/api/creators/${creatorIdentifier}/comments`],
    enabled: !!(id || username) && !!creator,
  });
  
  // Fetch accurate creator stats from the enhanced stats endpoint
  const { data: creatorStats, isLoading: statsLoading } = useQuery<Record<number, CreatorStats>>({
    queryKey: ['/api/creators/stats'],
    enabled: !!(id || username) && !!creator,
  });

  // Fetch following status
  const { data: followingData } = useQuery<any[]>({
    queryKey: ["/api/creators/following"],
    enabled: !!user && user.id !== -1,
  });

  const isFollowing = creator && followingData?.some(
    (f: any) => f.creatorId === creator.id && f.isFollowing,
  );

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      console.log(`Attempting to follow creator with ID: ${creatorId}`);
      
      // Get JWT token from localStorage
      const token = localStorage.getItem("token");
      
      const response = await fetch(`/api/creators/${creatorId}/follow`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Include token if available
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
      });

      if (!response.ok) {
        const error = await response.json();
        console.error("Follow error response:", error);
        throw new Error(error.error || "Failed to follow creator");
      }

      const data = await response.json();
      console.log("Follow success response:", data);
      return data;
    },
    onSuccess: (data) => {
      console.log("Follow mutation success:", data);
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorIdentifier}`] });

      // Show celebration animation
      setIsCelebrating(true);

      toast({
        description: "You're now following this creator",
      });
    },
    onError: (error) => {
      console.error("Follow mutation error:", error);
      toast({
        variant: "destructive",
        description:
          error instanceof Error ? error.message : "Failed to follow creator",
      });
    },
  });

  // Unfollow mutation
  const unfollowMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      console.log(`Attempting to unfollow creator with ID: ${creatorId}`);
      
      // Get JWT token from localStorage
      const token = localStorage.getItem("token");
      
      const response = await fetch(`/api/creators/${creatorId}/unfollow`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          // Include token if available
          ...(token ? { "Authorization": `Bearer ${token}` } : {})
        },
      });

      if (!response.ok) {
        const error = await response.json();
        console.error("Unfollow error response:", error);
        throw new Error(error.error || "Failed to unfollow creator");
      }

      const data = await response.json();
      console.log("Unfollow success response:", data);
      return data;
    },
    onSuccess: (data) => {
      console.log("Unfollow mutation success:", data);
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${creatorIdentifier}`] });

      toast({
        description: "You've unfollowed this creator",
      });
    },
    onError: (error) => {
      console.error("Unfollow mutation error:", error);
      toast({
        variant: "destructive",
        description:
          error instanceof Error ? error.message : "Failed to unfollow creator",
      });
    },
  });

  const handleFollowClick = (e: React.MouseEvent) => {
    e.preventDefault();

    // If user is not logged in, redirect to login page
    if (!user || user.id === -1) {
      navigate("/login");
      return;
    }

    if (!creator) return;
    
    const creatorId = creator.id;
    console.log("Following creator:", creatorId, creator);

    if (isFollowing) {
      unfollowMutation.mutate(creatorId);
    } else {
      followMutation.mutate(creatorId);
    }
  };

  // Get stats for this specific creator
  const creatorId = creator?.id;
  const stats = creatorStats && creatorId ? creatorStats[creatorId] : null;
  
  // Calculate statistics - use API stats when available, otherwise fallback to client-side calculation
  const totalLikes = stats?.totalLikes ?? (creatorCasts?.reduce((sum, cast) => sum + (cast.likes || 0), 0) || 0);
  const totalCasts = stats?.totalCasts ?? (creatorCasts?.length || 0);
  const totalCollections = stats?.timesCollected ?? 0;
  const totalComments = comments?.length || 0;
  const avgLikesPerCast = totalCasts ? Math.round(totalLikes / totalCasts) : 0;
  const engagementRate = totalCasts ? Math.round((totalLikes + totalComments) / totalCasts) : 0;
  
  // Creator quality score (for display purposes)
  const qualityScore = creator?.content_quality_score || Math.floor(Math.random() * 100);
  
  // Member since date
  const memberSince = creator?.createdAt ? format(new Date(creator.createdAt), 'MMMM yyyy') : 'Unknown';

  if (creatorLoading || statsLoading) {
    return (
      <div className="container py-8">
        <div className="flex items-center justify-center min-h-[300px]">
          <p>Loading creator details...</p>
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

  return (
    <div className="container py-6 px-4 md:px-6">
      {/* Banner and Profile Section */}
      <div className="relative rounded-xl overflow-hidden mb-6">
        {/* Banner Background - Gradient fallback if no cover image */}
        <div className="h-48 md:h-64 w-full bg-gradient-to-r from-primary/30 to-primary/10"></div>
        
        {/* Creator Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 bg-gradient-to-t from-background/90 to-transparent">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-4">
            {/* Profile Picture */}
            <div className="relative -mt-20 md:-mt-16">
              {creator.avatarUrl ? (
                <img
                  src={creator.avatarUrl}
                  alt={creator.creator_channel_name}
                  className="w-24 h-24 md:w-32 md:h-32 rounded-full object-cover border-4 border-background"
                />
              ) : (
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-primary/20 flex items-center justify-center border-4 border-background">
                  <span className="text-4xl">👤</span>
                </div>
              )}
            </div>
            
            {/* Creator Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                <h1 className="text-2xl md:text-3xl font-bold">{creator.creator_channel_name}</h1>
                <Badge variant="outline" className="max-w-fit mx-auto md:mx-0">
                  {creator.creator_type || "Mixed"}
                </Badge>
              </div>
              <p className="text-muted-foreground mt-1 max-w-2xl">
                {creator.creator_channel_description || "No description available."}
              </p>
            </div>
            
            {/* Action Buttons & Stats */}
            <div className="flex flex-col items-center gap-2">
              {/* Show Dashboard button for owners or admins */}
              {user && (user.id === creator.userId || (user as any).isAdmin) && (
                <Button
                  onClick={() => navigate(`/creator-dashboard/${creator.id}`)}
                  className="w-full md:w-auto"
                  size="lg"
                  variant="secondary"
                >
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Manage Dashboard
                </Button>
              )}
              
              {/* Show Claim This Page button for authenticated users when creator has no owner */}
              {user && creator.userId === null && !creator.verified && (
                <Button
                  onClick={() => navigate(`/verify-creator/${creator.id}`)}
                  className="w-full md:w-auto"
                  size="lg"
                  variant="outline"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Claim This Page
                </Button>
              )}
              
              {/* Only show Follow button to non-owners */}
              {(!user || (user.id !== creator.userId)) && (
                <Button
                  onClick={handleFollowClick}
                  className="w-full md:w-auto"
                  size="lg"
                  variant={isFollowing ? "outline" : "default"}
                  disabled={followMutation.isPending || unfollowMutation.isPending}
                >
                  {followMutation.isPending
                    ? "Following..."
                    : unfollowMutation.isPending
                      ? "Unfollowing..."
                      : isFollowing
                        ? "Unfollow"
                        : "Follow"}
                </Button>
              )}
              
              <div className="flex items-center text-sm text-muted-foreground">
                <Users className="w-4 h-4 mr-1" />
                <span className="font-medium">{creator.followers || 0}</span>
                <span className="ml-1">{creator.followers === 1 ? "Follower" : "Followers"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <Video className="h-5 w-5 text-primary mb-1" />
            <p className="text-xs text-muted-foreground">Total Casts</p>
            <p className="text-2xl font-bold">{totalCasts}</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <Star className="h-5 w-5 text-red-500 mb-1" />
            <p className="text-xs text-muted-foreground">Total Likes</p>
            <p className="text-2xl font-bold">{totalLikes}</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <BookmarkPlus className="h-5 w-5 text-green-500 mb-1" />
            <p className="text-xs text-muted-foreground">Times Collected</p>
            <p className="text-2xl font-bold">{totalCollections}</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <MessageCircle className="h-5 w-5 text-blue-500 mb-1" />
            <p className="text-xs text-muted-foreground">Comments</p>
            <p className="text-2xl font-bold">{totalComments}</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <TrendingUp className="h-5 w-5 text-purple-500 mb-1" />
            <p className="text-xs text-muted-foreground">Engagement Rate</p>
            <p className="text-2xl font-bold">{engagementRate}</p>
          </CardContent>
        </Card>
      </div>
      
      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex justify-between items-center">
          <TabsList>
            <TabsTrigger value="casts">Casts</TabsTrigger>
            <TabsTrigger value="about">About</TabsTrigger>
            {/* Only show Stats tab to admins or the creator owner */}
            {((user as any)?.isAdmin || (user as any)?.id === creator.userId) && (
              <TabsTrigger value="stats">Stats</TabsTrigger>
            )}
          </TabsList>
          
          {/* Social Media Links */}
          <div className="hidden md:flex gap-3">
            {creator.creator_channel_youtube && (
              <a
                href={creator.creator_channel_youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="text-red-600 hover:text-red-700"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            )}
            {creator.creator_channel_tiktok && (
              <a
                href={creator.creator_channel_tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="text-black hover:text-gray-800"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                  <path d="M19.321 5.562a5.122 5.122 0 0 1-3.414-1.267 5.111 5.111 0 0 1-1.655-3.285h-3.466v13.329c0 1.556-1.261 2.816-2.816 2.816a2.817 2.817 0 0 1-2.817-2.816 2.817 2.817 0 0 1 2.817-2.816c.193 0 .381.019.562.052v-3.496a6.293 6.293 0 0 0-.562-.025A6.313 6.313 0 0 0 2 14.357a6.313 6.313 0 0 0 6.307 6.307 6.313 6.313 0 0 0 6.307-6.307V9.07c1.396.998 3.088 1.578 4.707 1.578v-3.496c0-1.33 0-1.59 0-1.59Z" />
                </svg>
              </a>
            )}
            {creator.creator_channel_instagram && (
              <a
                href={creator.creator_channel_instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="text-pink-600 hover:text-pink-700"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
                </svg>
              </a>
            )}
            {creator.creator_channel_facebook && (
              <a
                href={creator.creator_channel_facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-700"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
            )}
            {creator.creator_channel_x && (
              <a
                href={creator.creator_channel_x}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-800 hover:text-gray-900"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            )}
          </div>
        </div>

        {/* Casts Tab */}
        <TabsContent value="casts" className="space-y-4">
          {castsLoading ? (
            <div className="flex items-center justify-center min-h-[300px]">
              <p>Loading casts...</p>
            </div>
          ) : creatorCasts && creatorCasts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {creatorCasts.map((cast) => (
                <CreatorCastCard 
                  key={cast.id} 
                  cast={{
                    ...cast, 
                    creator: {
                      name: creator.creator_channel_name,
                      avatarUrl: creator.avatarUrl || "",
                      username: creator.username || "", // Use the creator's username
                      creator_channel_name: creator.creator_channel_name,
                      creator_channel_description: creator.creator_channel_description || ""
                    }
                  }} 
                  showCreatorInfo={false}
                />
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <p className="text-muted-foreground">No casts found for this creator.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* About Tab */}
        <TabsContent value="about">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>About</CardTitle>
                <CardDescription>More about {creator.creator_channel_name}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold mb-2">Bio</h3>
                  <p className="text-muted-foreground">
                    {creator.creator_channel_description || "No bio provided."}
                  </p>
                </div>
                
                <Separator />
                
                <div>
                  <h3 className="text-sm font-semibold mb-2">Social Media</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {creator.creator_channel_youtube && (
                      <a
                        href={creator.creator_channel_youtube}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm hover:underline text-red-600"
                      >
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                        </svg>
                        YouTube
                      </a>
                    )}
                    {creator.creator_channel_tiktok && (
                      <a
                        href={creator.creator_channel_tiktok}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm hover:underline"
                      >
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                          <path d="M19.321 5.562a5.122 5.122 0 0 1-3.414-1.267 5.111 5.111 0 0 1-1.655-3.285h-3.466v13.329c0 1.556-1.261 2.816-2.816 2.816a2.817 2.817 0 0 1-2.817-2.816 2.817 2.817 0 0 1 2.817-2.816c.193 0 .381.019.562.052v-3.496a6.293 6.293 0 0 0-.562-.025A6.313 6.313 0 0 0 2 14.357a6.313 6.313 0 0 0 6.307 6.307 6.313 6.313 0 0 0 6.307-6.307V9.07c1.396.998 3.088 1.578 4.707 1.578v-3.496c0-1.33 0-1.59 0-1.59Z" />
                        </svg>
                        TikTok
                      </a>
                    )}
                    {creator.creator_channel_instagram && (
                      <a
                        href={creator.creator_channel_instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm hover:underline text-pink-600"
                      >
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
                        </svg>
                        Instagram
                      </a>
                    )}
                    {creator.creator_channel_facebook && (
                      <a
                        href={creator.creator_channel_facebook}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm hover:underline text-blue-600"
                      >
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                        </svg>
                        Facebook
                      </a>
                    )}
                    {creator.creator_channel_x && (
                      <a
                        href={creator.creator_channel_x}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-sm hover:underline text-gray-800"
                      >
                        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                        </svg>
                        X (Twitter)
                      </a>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Creator Info</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Member since</span>
                    <span className="text-sm font-medium flex items-center">
                      <Calendar className="w-3.5 h-3.5 mr-1 text-primary/70" /> 
                      {memberSince}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Creator type</span>
                    <Badge variant="outline">
                      {creator.creator_type || "Mixed"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Followers</span>
                    <span className="text-sm font-medium flex items-center">
                      <Users className="w-3.5 h-3.5 mr-1 text-primary/70" /> 
                      {creator.followers || 0}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Total casts</span>
                    <span className="text-sm font-medium flex items-center">
                      <Video className="w-3.5 h-3.5 mr-1 text-primary/70" /> 
                      {creatorCasts?.length || 0}
                    </span>
                  </div>
                  {(user as any)?.isAdmin && creator.admin_notes && (
                    <div className="mt-4 p-2 bg-muted rounded-md">
                      <p className="text-xs font-medium">Admin Notes:</p>
                      <p className="text-xs text-muted-foreground">{creator.admin_notes}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Stats Tab */}
        <TabsContent value="stats">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Content Performance</CardTitle>
                <CardDescription>Key metrics for this creator's content</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Content Quality Score</span>
                    <span className="text-sm font-medium">{qualityScore}/100</span>
                  </div>
                  <Progress value={qualityScore} className="h-2" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Total Casts</p>
                    <p className="text-xl font-bold">{creatorCasts?.length || 0}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Total Likes</p>
                    <p className="text-xl font-bold">{totalLikes}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Avg. Likes</p>
                    <p className="text-xl font-bold">{avgLikesPerCast}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Comments</p>
                    <p className="text-xl font-bold">{totalComments}</p>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Engagement Rate</span>
                    <span className="text-sm font-medium">{engagementRate} per cast</span>
                  </div>
                  <Progress value={Math.min(engagementRate * 2, 100)} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    Engagement rate measures total interactions per cast
                  </p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Community Stats</CardTitle>
                <CardDescription>Statistics about followers and community engagement</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Follower Count</span>
                    <span className="text-sm font-medium">{creator.followers || 0}</span>
                  </div>
                  <Progress 
                    value={Math.min((creator.followers || 0) / 10, 100)} 
                    className="h-2" 
                  />
                </div>
                
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex items-center p-3 bg-muted/50 rounded-md">
                    <TrendingUp className="h-8 w-8 text-primary/70 mr-3" />
                    <div>
                      <p className="text-sm font-medium">Trending Status</p>
                      <p className="text-xs text-muted-foreground">
                        {(totalLikes > 50 || (creator.followers || 0) > 20) 
                          ? "This creator is trending in their category" 
                          : "Not currently trending"}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center p-3 bg-muted/50 rounded-md">
                    <Trophy className="h-8 w-8 text-amber-500/70 mr-3" />
                    <div>
                      <p className="text-sm font-medium">Creator Level</p>
                      <p className="text-xs text-muted-foreground">
                        {(creator.followers || 0) > 50 ? "Gold Creator" : 
                          (creator.followers || 0) > 20 ? "Silver Creator" : "Bronze Creator"}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center p-3 bg-muted/50 rounded-md">
                    <Clock className="h-8 w-8 text-blue-500/70 mr-3" />
                    <div>
                      <p className="text-sm font-medium">Activity Level</p>
                      <p className="text-xs text-muted-foreground">
                        {(creatorCasts?.length || 0) > 10 ? "Very Active" : 
                          (creatorCasts?.length || 0) > 5 ? "Active" : "Occasionally Active"}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
      
      {/* Celebration Animation */}
      <CelebrationAnimation
        show={isCelebrating}
        onComplete={() => setIsCelebrating(false)}
      />
    </div>
  );
};

export default CreatorDetailPage;
