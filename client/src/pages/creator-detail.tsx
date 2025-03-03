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
import { format, parseISO } from "date-fns";
import { Eye, Heart, MessageCircle, Share2, Users, Star, TrendingUp, Trophy, Clock, Calendar, Video, Award } from "lucide-react";
import type { Cast, Creator } from "@db/schema";

// Achievement type definition
type Achievement = {
  id: number;
  name: string;
  description: string;
  icon: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  category: 'engagement' | 'content' | 'community' | 'streak';
  requirement: {
    type: string;
    value: number;
  };
  rewardAmount: number;
  earned: boolean;
  progress: number;
  earnedAt: string | null;
  isActive: boolean;
};

const CreatorDetailPage = () => {
  const { id } = useParams();
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("casts");

  // Get current user data to check authentication
  const { data: user } = useQuery({
    queryKey: ["/api/user"],
  });

  // Fetch creator details
  const {
    data: creator,
    isLoading: creatorLoading,
    error: creatorError,
  } = useQuery<Creator>({
    queryKey: [`/api/creators/${id}`],
    enabled: !!id,
  });

  // Fetch creator casts
  const { data: creatorCasts, isLoading: castsLoading } = useQuery<Cast[]>({
    queryKey: [`/api/creators/${id}/casts`],
    enabled: !!id,
  });

  // Fetch creator comments
  const { data: comments } = useQuery<any[]>({
    queryKey: [`/api/creators/${id}/comments`],
    enabled: !!id,
  });

  // Fetch following status
  const { data: followingData } = useQuery<any[]>({
    queryKey: ["/api/creators/following"],
    enabled: !!user && user.id !== -1,
  });
  
  // Fetch creator achievements
  const { 
    data: achievements,
    isLoading: achievementsLoading
  } = useQuery<Achievement[]>({
    queryKey: [`/api/creators/${id}/achievements`],
    enabled: !!id,
  });

  const isFollowing = followingData?.some(
    (f: any) => f.creatorId === parseInt(id as string) && f.isFollowing,
  );

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: async (creatorId: number) => {
      const response = await fetch(`/api/creators/${creatorId}/follow`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to follow creator");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${id}`] });

      toast({
        description: "You're now following this creator",
      });
    },
    onError: (error) => {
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
      const response = await fetch(`/api/creators/${creatorId}/unfollow`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to unfollow creator");
      }

      return response.json();
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });
      queryClient.invalidateQueries({ queryKey: [`/api/creators/${id}`] });

      toast({
        description: "You've unfollowed this creator",
      });
    },
    onError: (error) => {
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

    const creatorId = parseInt(id as string);

    if (isFollowing) {
      unfollowMutation.mutate(creatorId);
    } else {
      followMutation.mutate(creatorId);
    }
  };

  // Calculate statistics
  const totalLikes = creatorCasts?.reduce((sum, cast) => sum + (cast.likes || 0), 0) || 0;
  const totalComments = comments?.length || 0;
  const avgLikesPerCast = creatorCasts?.length ? Math.round(totalLikes / creatorCasts.length) : 0;
  const engagementRate = creatorCasts?.length ? Math.round((totalLikes + totalComments) / creatorCasts.length) : 0;
  
  // Creator quality score (for display purposes)
  const qualityScore = creator?.content_quality_score || Math.floor(Math.random() * 100);
  
  // Member since date
  const memberSince = creator?.createdAt ? format(new Date(creator.createdAt), 'MMMM yyyy') : 'Unknown';

  if (creatorLoading) {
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
            
            {/* Follow Button & Stats */}
            <div className="flex flex-col items-center gap-2">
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <Video className="h-5 w-5 text-primary mb-1" />
            <p className="text-xs text-muted-foreground">Total Casts</p>
            <p className="text-2xl font-bold">{creatorCasts?.length || 0}</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 flex flex-col items-center justify-center">
            <Heart className="h-5 w-5 text-red-500 mb-1" />
            <p className="text-xs text-muted-foreground">Total Likes</p>
            <p className="text-2xl font-bold">{totalLikes}</p>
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
            <TrendingUp className="h-5 w-5 text-green-500 mb-1" />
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
            <TabsTrigger value="achievements">
              <div className="flex items-center gap-1">
                <Award className="w-4 h-4" />
                <span>Achievements</span>
              </div>
            </TabsTrigger>
            {/* Only show Stats tab to admins or the creator owner */}
            {(user?.isAdmin || user?.id === creator.owner_id) && (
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
                  cast={{...cast, creator: {
                    name: creator.creator_channel_name,
                    avatarUrl: creator.avatarUrl,
                    username: creator.owner?.username,
                    creator_channel_name: creator.creator_channel_name,
                    creator_channel_description: creator.creator_channel_description,
                  }}} 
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
                  {user?.isAdmin && creator.admin_notes && (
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

        {/* Achievements Tab */}
        <TabsContent value="achievements">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold">Achievements</h2>
                <p className="text-muted-foreground">Milestones and badges earned by this creator</p>
              </div>
            </div>
            
            {achievementsLoading ? (
              <div className="flex items-center justify-center min-h-[300px]">
                <p>Loading achievements...</p>
              </div>
            ) : achievements && achievements.length > 0 ? (
              <div className="grid gap-6">
                {/* Achievement Categories */}
                {['engagement', 'content', 'community', 'streak'].map((category) => {
                  const categoryAchievements = achievements.filter(a => a.category === category);
                  if (categoryAchievements.length === 0) return null;
                  
                  return (
                    <div key={category} className="space-y-4">
                      <h3 className="text-lg font-semibold capitalize">
                        {category} {category === 'streak' ? 'Consistency' : 'Achievements'}
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {categoryAchievements.map((achievement) => (
                          <Card 
                            key={achievement.id}
                            className={`transition-all hover:shadow-md ${achievement.earned ? 'border-primary/50' : 'opacity-70'}`}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-start gap-3">
                                <div className={`p-2 rounded-full ${
                                  achievement.tier === 'bronze' ? 'bg-amber-800/20 text-amber-800' :
                                  achievement.tier === 'silver' ? 'bg-slate-300/30 text-slate-600' :
                                  achievement.tier === 'gold' ? 'bg-amber-300/30 text-amber-700' :
                                  'bg-slate-700/20 text-slate-700'
                                }`}>
                                  {achievement.icon ? (
                                    <span className="text-xl">{achievement.icon}</span>
                                  ) : (
                                    <Trophy className="h-6 w-6" />
                                  )}
                                </div>
                                
                                <div className="flex-1">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-medium text-sm">{achievement.name}</h4>
                                    <Badge variant={achievement.earned ? "default" : "outline"} className="text-[10px]">
                                      {achievement.tier}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{achievement.description}</p>
                                  
                                  <div className="mt-2">
                                    <div className="flex justify-between text-xs mb-1">
                                      <span>Progress</span>
                                      <span>{achievement.progress}%</span>
                                    </div>
                                    <Progress value={achievement.progress} className="h-1.5" />
                                  </div>
                                  
                                  {achievement.earned && (
                                    <div className="mt-2 flex items-center gap-1.5 text-xs text-primary">
                                      <Trophy className="h-3 w-3" />
                                      <span>Earned {achievement.earnedAt ? format(new Date(achievement.earnedAt), 'MMM d, yyyy') : ''}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <div className="flex flex-col items-center">
                    <Trophy className="h-12 w-12 text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">No achievements found for this creator.</p>
                    <p className="text-xs text-muted-foreground mt-2">Achievements are earned through active participation and content creation.</p>
                  </div>
                </CardContent>
              </Card>
            )}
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
                        {(totalLikes > 50 || creator.followers > 20) 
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
                        {creator.followers > 50 ? "Gold Creator" : 
                          creator.followers > 20 ? "Silver Creator" : "Bronze Creator"}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center p-3 bg-muted/50 rounded-md">
                    <Clock className="h-8 w-8 text-blue-500/70 mr-3" />
                    <div>
                      <p className="text-sm font-medium">Activity Level</p>
                      <p className="text-xs text-muted-foreground">
                        {creatorCasts?.length > 10 ? "Very Active" : 
                          creatorCasts?.length > 5 ? "Active" : "Occasionally Active"}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CreatorDetailPage;
