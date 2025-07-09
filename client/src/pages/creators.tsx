import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link, Redirect, useParams, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Video, 
  Heart, 
  Share, 
  Search, 
  Users,
  TrendingUp,
  Star,
  Fish,
  Play,
  Eye,
  MessageCircle,
  Award,
  Calendar,
  MapPin,
  Filter,
  Globe,
  UserPlus,
  UserCheck,
  Activity,
  Target,
  Crown,
  Zap
} from "lucide-react";
import type { Creator, Cast } from "@db/schema";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useState } from "react";
import Masonry from "react-masonry-css";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { usePermission } from "@/hooks/use-permission";
import { useUser } from "@/hooks/use-user";
import type { User } from "@db/schema";
import { CelebrationAnimation } from "@/components/celebration-animation";
import { motion } from "framer-motion";

const creatorTypes = [
  { value: "bass", label: "Bass Fishing" },
  { value: "catfish", label: "Catfishing" },
  { value: "panfish", label: "Panfishing" },
  { value: "muskie", label: "Muskie Fishing" },
  { value: "multi", label: "Multi-Species" },
];

type CreatorWithCasts = Creator & {
  casts?: Cast[];
  isFollowing?: boolean;
  followers?: number;
  followersList?: {
    id: number;
    username: string;
    followedAt: string;
  }[];
};

export default function CreatorsPage() {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [showFollowing, setShowFollowing] = useState(false);
  const [activeTab, setActiveTab] = useState("discover");
  const { user } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [celebratingCreatorId, setCelebratingCreatorId] = useState<
    number | null
  >(null);

  // Query for creators
  const { data: creators, isLoading } = useQuery<CreatorWithCasts[]>({
    queryKey: ["/api/creators"],
  });

  // Query for follow status
  const { data: creatorFollowStatus } = useQuery<
    { creatorId: number; isFollowing: boolean }[]
  >({
    queryKey: ["/api/creators/following"],
    enabled: !!user,
  });

  // Query for creator stats
  const { data: creatorStats } = useQuery<
    Record<
      number,
      { totalCasts: number; totalLikes: number; totalShares: number }
    >
  >({
    queryKey: ["/api/creators/stats"],
  });

  const handleFollow = async (creatorId: number) => {
    if (!user) {
      toast({
        description: "Please log in to follow creators",
        variant: "destructive",
      });
      return;
    }

    const isCurrentlyFollowing = creatorFollowStatus?.find(
      (f) => f.creatorId === creatorId,
    )?.isFollowing;

    try {
      const method = isCurrentlyFollowing ? "DELETE" : "POST";
      const endpoint = `/api/creators/${creatorId}/${isCurrentlyFollowing ? "unfollow" : "follow"}`;

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(errorData || "Failed to update follow status");
      }

      const result = await response.json();

      // Optimistically update the following status
      queryClient.setQueryData<{ creatorId: number; isFollowing: boolean }[]>(
        ["/api/creators/following"],
        (old) => {
          if (!old) return [{ creatorId, isFollowing: !isCurrentlyFollowing }];

          const exists = old.some((f) => f.creatorId === creatorId);
          if (exists) {
            return old.map((f) =>
              f.creatorId === creatorId
                ? { ...f, isFollowing: !isCurrentlyFollowing }
                : f,
            );
          } else {
            return [...old, { creatorId, isFollowing: true }];
          }
        },
      );

      // Trigger celebration animation for new follows
      if (!isCurrentlyFollowing) {
        setCelebratingCreatorId(creatorId);
        // Reset celebration after animation
        setTimeout(() => setCelebratingCreatorId(null), 1500);
      }

      // Invalidate relevant queries to ensure fresh data
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["/api/creators"] }),
        queryClient.invalidateQueries({
          queryKey: ["/api/creators/following"],
        }),
      ]);

      toast({
        description:
          result.message ||
          `Successfully ${isCurrentlyFollowing ? "unfollowed" : "followed"} creator`,
      });
    } catch (error) {
      console.error("Follow error:", error);
      toast({
        description:
          error instanceof Error
            ? error.message
            : "Failed to update follow status",
        variant: "destructive",
      });

      // Revert optimistic update on error
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
    }
  };

  // Filter creators based on search and type
  const filteredCreators = creators
    ?.map((creator) => ({
      ...creator,
      isFollowing:
        creatorFollowStatus?.some(
          (f) => f.creatorId === creator.id && f.isFollowing,
        ) || false,
    }))
    .filter((creator) => {
      const matchesSearch =
        !search ||
        creator.creator_channel_name
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        creator.creator_channel_description
          ?.toLowerCase()
          .includes(search.toLowerCase());

      // Handle the type filter - when "all" is selected, any type matches
      // Otherwise, only creators with the exact type match
      const matchesType = 
        selectedType === "all" || creator.creator_type === selectedType;
      
      // Handle the following filter - completely independent of the type filter
      // showFollowing = true: only show creators the user is following (regardless of type)
      // showFollowing = false: apply normal type filtering
      const matchesFollowing = !user ? true : (!showFollowing || creator.isFollowing);

      return matchesSearch && matchesType && matchesFollowing;
    });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="h-12 w-12 border-4 border-primary rounded-full border-t-transparent"
        />
      </div>
    );
  }

  // Get stats for dashboard
  const totalCreators = creators?.length || 0;
  const followingCount = filteredCreators?.filter(c => c.isFollowing).length || 0;
  const activeTodayCount = Math.floor(totalCreators * 0.7); // Simulate active creators

  return (
    <div className="relative w-full min-h-screen bg-gradient-to-br from-purple-50 via-white to-orange-50">
      
      {/* Hero Section */}
      <div className="relative">
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-100 rounded-full opacity-50 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-orange-100 rounded-full opacity-50 blur-3xl" />
        </div>
        
        {/* Hero Content */}
        <div className="relative px-4 py-16 md:py-24">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              
              {/* Left Column - Welcome & Stats */}
              <motion.div 
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="space-y-8"
              >
                <div>
                  <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-purple-600 to-orange-600 bg-clip-text text-transparent mb-4">
                    Creator Hub
                  </h1>
                  <p className="text-xl text-gray-600 leading-relaxed mb-8">
                    Connect with passionate fishing creators sharing their expertise, catches, and adventures. 
                    Join a community of authentic fishing enthusiasts.
                  </p>
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Users className="h-6 w-6 text-purple-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{totalCreators}</div>
                    <div className="text-sm text-gray-600">Creators</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Activity className="h-6 w-6 text-green-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{activeTodayCount}</div>
                    <div className="text-sm text-gray-600">Active</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Heart className="h-6 w-6 text-red-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{followingCount}</div>
                    <div className="text-sm text-gray-600">Following</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Video className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">Live</div>
                    <div className="text-sm text-gray-600">Content</div>
                  </motion.div>
                </div>
              </motion.div>

              {/* Right Column - Quick Actions */}
              <motion.div 
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
                className="space-y-6"
              >
                
                {/* Quick Action Cards */}
                <div className="grid gap-4">
                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-100 rounded-xl">
                          <Crown className="h-6 w-6 text-purple-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">Top Creators</h3>
                          <p className="text-sm text-gray-600">Discover verified fishing experts and pro anglers</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-orange-100 rounded-xl">
                          <Fish className="h-6 w-6 text-orange-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">Fresh Content</h3>
                          <p className="text-sm text-gray-600">Latest catches, techniques, and fishing adventures</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-blue-100 rounded-xl">
                          <Target className="h-6 w-6 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">Learn & Connect</h3>
                          <p className="text-sm text-gray-600">Follow creators and get personalized content</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Tabs */}
      <div className="relative bg-white/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-8">
          
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:grid-cols-3 mb-8">
              <TabsTrigger value="discover" className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                <span className="hidden sm:inline">Discover</span>
              </TabsTrigger>
              <TabsTrigger value="following" className="flex items-center gap-2">
                <Heart className="h-4 w-4" />
                <span className="hidden sm:inline">Following</span>
              </TabsTrigger>
              <TabsTrigger value="trending" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                <span className="hidden sm:inline">Trending</span>
              </TabsTrigger>
            </TabsList>

            {/* Discover Tab */}
            <TabsContent value="discover" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Search and Filter Interface */}
                <Card className="p-6">
                  <CardHeader className="px-0 pt-0">
                    <CardTitle className="flex items-center gap-2">
                      <Filter className="h-5 w-5" />
                      Find Your Perfect Creator
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-0 space-y-6">
                    
                    {/* Search Bar */}
                    <div>
                      <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
                        <Search className="h-4 w-4" />
                        Search Creators
                      </h3>
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search by name, content, or specialty..."
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                    </div>

                    {/* Creator Type Filter */}
                    <div>
                      <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
                        <Fish className="h-4 w-4" />
                        Fishing Specialty
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        <Button 
                          variant={selectedType === "all" ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedType("all")}
                        >
                          All Specialties
                        </Button>
                        {creatorTypes.map((type) => (
                          <Button
                            key={type.value}
                            variant={selectedType === type.value ? "default" : "outline"}
                            size="sm"
                            onClick={() => setSelectedType(type.value)}
                          >
                            {type.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                    
                    {/* Results Summary */}
                    <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                      <span className="text-sm font-medium text-purple-900">
                        Found {filteredCreators?.length || 0} creator{(filteredCreators?.length || 0) !== 1 ? 's' : ''}
                      </span>
                      {search && (
                        <Badge variant="secondary">
                          Searching: "{search}"
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Creator Results */}
                {filteredCreators && filteredCreators.length > 0 ? (
                  <Masonry
                    breakpointCols={{
                      default: 3,
                      1100: 2,
                      700: 1,
                    }}
                    className="flex -ml-6"
                    columnClassName="pl-6"
                  >
                    {filteredCreators.map((creator) => (
          <div key={creator.id} className="relative">
            <Link href={`/creator/@${creator.creator_channel_name.replace(/\s+/g, '')}`}>
              <Card className="group mb-6 p-4 h-full transition-all hover:shadow-lg hover:scale-[1.02] bg-white border-orange-200/40 rounded-xl">
                <div className="flex flex-col h-full space-y-4">
                  {/* Creator Info */}
                  <div className="flex items-start gap-4">
                    <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                      <AvatarImage src={creator.avatarUrl || undefined} />
                      <AvatarFallback>
                        {creator.creator_channel_name[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h2 className="text-xl font-semibold truncate group-hover:text-primary transition-colors">
                        {creator.creator_channel_name}
                      </h2>
                      <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">
                        {creatorTypes.find(
                          (t) => t.value === creator.creator_type,
                        )?.label || "All Types"}
                      </span>
                    </div>
                  </div>

                  {/* Statistics */}
                  <div className="grid grid-cols-3 gap-4 mt-auto">
                    <div className="space-y-1 text-center p-3 rounded-lg bg-orange-50/40">
                      <Video className="h-4 w-4 mx-auto text-primary" />
                      <p className="text-lg font-semibold">
                        {creatorStats?.[creator.id]?.totalCasts || 0}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Total Casts
                      </p>
                    </div>
                    <div className="space-y-1 text-center p-3 rounded-lg bg-orange-50/40">
                      <Heart className="h-4 w-4 mx-auto text-red-500" />
                      <p className="text-lg font-semibold">
                        {creatorStats?.[creator.id]?.totalLikes || 0}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Total Likes
                      </p>
                    </div>
                    <div className="space-y-1 text-center p-3 rounded-lg bg-orange-50/40">
                      <Share className="h-4 w-4 mx-auto text-blue-500" />
                      <p className="text-lg font-semibold">
                        {creatorStats?.[creator.id]?.totalShares || 0}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Total Shares
                      </p>
                    </div>
                  </div>

                  {/* Created Follow Button - only show interactive version for logged in users with valid IDs */}
                  {user && user.id !== -1 ? (
                    <Button
                      onClick={(e) => {
                        e.preventDefault(); // Prevent navigation
                        handleFollow(creator.id);
                      }}
                      className="w-full mt-4"
                    >
                      {creator.isFollowing
                        ? "Unfollow Creator"
                        : "Follow Creator"}
                    </Button>
                  ) : (
                    <Button
                      onClick={(e) => {
                        e.preventDefault(); // Prevent navigation
                        // Redirect to login if not logged in
                        window.location.href = `/login?ref=${encodeURIComponent(window.location.pathname)}`;
                      }}
                      className="w-full mt-4"
                    >
                      Login to Follow
                    </Button>
                  )}

                  {/* Followers Avatar List */}
                  <div className="flex -space-x-1 overflow-hidden mt-3 justify-center">
                    {Array.from({
                      length: Math.min(creator.followers || 0, 8),
                    }).map((_, index) => (
                      <div
                        key={index}
                        className="w-5 h-5 rounded-full bg-primary/10 border border-background flex items-center justify-center"
                      >
                        <span className="text-[8px]">👤</span>
                      </div>
                    ))}
                    {(creator.followers || 0) > 8 && (
                      <div className="w-5 h-5 rounded-full bg-primary/10 border border-background flex items-center justify-center text-[10px] font-medium">
                        +{(creator.followers || 0) - 8}
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-center mt-1 text-muted-foreground">
                    {creator.followers || 0}{" "}
                    {creator.followers === 1 ? "Follower" : "Followers"}
                  </div>

                  {/* Debug Followers Table */}
                  {false && (
                    <div className="mt-4 p-2 bg-muted/50 rounded-lg text-xs">
                      <div className="font-medium mb-1">Debug: Follower Details</div>
                      <div className="space-y-1">
                        {creator.followersList?.map((follower, index) => (
                          <div key={index} className="flex justify-between">
                            <span>{follower.username}</span>
                            <span className="text-muted-foreground">{new Date(follower.followedAt).toLocaleDateString()}</span>
                          </div>
                        )) || (
                          <div className="text-muted-foreground italic">No detailed follower information available</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Moved Recent Casts below the statistics */}
                  {creator.casts && creator.casts.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-sm font-medium text-muted-foreground">
                        Recent Casts
                      </h3>
                      <div className="grid grid-cols-2 gap-2">
                        {creator.casts.slice(0, 2).map((cast) => (
                          <div
                            key={cast.id}
                            className="relative aspect-video rounded-lg overflow-hidden bg-muted"
                          >
                            <img
                              src={cast.thumbnailUrl || ""}
                              alt={cast.title}
                              className="object-cover w-full h-full"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                            <div className="absolute bottom-2 left-2 right-2">
                              <p className="text-xs text-white line-clamp-2">
                                {cast.title}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </Link>

            {/* Celebration Animation */}
            <CelebrationAnimation
              show={celebratingCreatorId === creator.id}
              onComplete={() => setCelebratingCreatorId(null)}
            />
          </div>
                    ))}
                  </Masonry>
                ) : (
                  <Card className="p-8 text-center">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Creators Found</h3>
                    <p className="text-gray-600">Try adjusting your search criteria or browse all creators</p>
                  </Card>
                )}
              </motion.div>
            </TabsContent>

            {/* Following Tab */}
            <TabsContent value="following" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Creators You Follow</h2>
                  <p className="text-gray-600">Your personalized creator feed</p>
                </div>
                
                {user && user.id !== -1 ? (
                  <>
                    {filteredCreators?.filter(c => c.isFollowing).length > 0 ? (
                      <Masonry
                        breakpointCols={{
                          default: 3,
                          1100: 2,
                          700: 1,
                        }}
                        className="flex -ml-6"
                        columnClassName="pl-6"
                      >
                        {filteredCreators?.filter(c => c.isFollowing).map((creator) => (
                          <div key={creator.id} className="relative">
                            <Link href={`/creator/@${creator.creator_channel_name.replace(/\s+/g, '')}`}>
                              <Card className="group mb-6 p-4 h-full transition-all hover:shadow-lg hover:scale-[1.02] bg-white border-green-200/40 rounded-xl">
                                <div className="flex flex-col h-full space-y-4">
                                  <div className="flex items-start gap-4">
                                    <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                                      <AvatarImage src={creator.avatarUrl || undefined} />
                                      <AvatarFallback>
                                        {creator.creator_channel_name[0]}
                                      </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                      <h2 className="text-xl font-semibold truncate group-hover:text-primary transition-colors">
                                        {creator.creator_channel_name}
                                      </h2>
                                      <Badge className="bg-green-100 text-green-700">Following</Badge>
                                    </div>
                                  </div>
                                  <Button
                                    onClick={(e) => {
                                      e.preventDefault();
                                      handleFollow(creator.id);
                                    }}
                                    variant="outline"
                                    className="w-full mt-4"
                                  >
                                    <UserCheck className="h-4 w-4 mr-2" />
                                    Unfollow
                                  </Button>
                                </div>
                              </Card>
                            </Link>
                          </div>
                        ))}
                      </Masonry>
                    ) : (
                      <Card className="p-8 text-center">
                        <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Following Yet</h3>
                        <p className="text-gray-600 mb-4">Discover amazing creators and start following them</p>
                        <Button onClick={() => setActiveTab("discover")}>
                          Discover Creators
                        </Button>
                      </Card>
                    )}
                  </>
                ) : (
                  <Card className="p-8 text-center">
                    <UserPlus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Sign In to Follow Creators</h3>
                    <p className="text-gray-600 mb-4">Create an account to follow your favorite fishing creators</p>
                    <Button>
                      <Link href="/auth">Get Started</Link>
                    </Button>
                  </Card>
                )}
              </motion.div>
            </TabsContent>

            {/* Trending Tab */}
            <TabsContent value="trending" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Trending Creators</h2>
                  <p className="text-gray-600">Most popular creators this week</p>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Trending Content */}
                  <Card className="lg:col-span-2 p-6">
                    <CardHeader className="px-0 pt-0">
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5" />
                        Top Performers
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-0">
                      <div className="grid gap-4">
                        {filteredCreators?.slice(0, 6).map((creator, index) => (
                          <Card key={creator.id} className="p-4 hover:shadow-md transition-shadow">
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-orange-500' : 'bg-blue-500'}`}>
                                  {index + 1}
                                </div>
                                <Avatar className="h-12 w-12">
                                  <AvatarImage src={creator.avatarUrl || undefined} />
                                  <AvatarFallback>{creator.creator_channel_name[0]}</AvatarFallback>
                                </Avatar>
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold">{creator.creator_channel_name}</h3>
                                <p className="text-sm text-gray-600">{creatorStats?.[creator.id]?.totalLikes || 0} likes this week</p>
                              </div>
                              <div className="text-right">
                                <Badge variant="secondary">{creator.followers || 0} followers</Badge>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Sidebar Stats */}
                  <div className="space-y-4">
                    <Card className="p-6">
                      <CardHeader className="px-0 pt-0">
                        <CardTitle className="flex items-center gap-2">
                          <Activity className="h-5 w-5" />
                          Creator Stats
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-0 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Total Creators</span>
                          <Badge variant="secondary">{totalCreators}</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">Active Today</span>
                          <Badge variant="secondary">{activeTodayCount}</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">You're Following</span>
                          <Badge variant="secondary">{followingCount}</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="p-6">
                      <CardHeader className="px-0 pt-0">
                        <CardTitle>Quick Actions</CardTitle>
                      </CardHeader>
                      <CardContent className="px-0 space-y-3">
                        <Button className="w-full justify-start" variant="outline" onClick={() => setActiveTab("discover")}>
                          <Search className="h-4 w-4 mr-2" />
                          Discover New Creators
                        </Button>
                        <Button className="w-full justify-start" variant="outline">
                          <Link href="/add-cast" className="flex items-center">
                            <Video className="h-4 w-4 mr-2" />
                            Share Your Cast
                          </Link>
                        </Button>
                        <Button className="w-full justify-start" variant="outline">
                          <Link href="/creator-dashboard" className="flex items-center">
                            <Crown className="h-4 w-4 mr-2" />
                            Creator Dashboard
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </motion.div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

// Creator detail page component
const CreatorDetailPage = () => {
  const { id } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { data: user } = useQuery({ queryKey: ["/api/user"] });
  const queryClient = useQueryClient();
  
  // Handle both numeric IDs and @channelname format 
  // No encoding needed as spaces already removed in URLs and route handling
  const creatorIdentifier = id;

  // Fetch creator details
  const { data: creator, isLoading: creatorLoading } = useQuery({
    queryKey: [`/api/creators/${creatorIdentifier}`],
    enabled: !!id,
  });

  // Fetch creator casts
  const { data: creatorCasts, isLoading: castsLoading } = useQuery({
    queryKey: [`/api/creators/${creatorIdentifier}/casts`],
    enabled: !!id,
  });

  // Fetch following status
  const { data: followingData } = useQuery({
    queryKey: ["/api/creators/following"],
    enabled: !!user && user.id !== -1,
  });

  const isFollowing = followingData?.some(
    (f) => f.creatorId === parseInt(id as string) && f.isFollowing,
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
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });
      toast({
        description: "Successfully followed creator",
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
      queryClient.invalidateQueries({ queryKey: ["/api/creators/following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/creators"] });
      toast({
        description: "Successfully unfollowed creator",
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

  if (creatorLoading) {
    return <div className="container py-8">Loading creator details...</div>;
  }

  if (!creator) {
    return <div className="container py-8">Creator not found</div>;
  }

  return (
    <div className="container py-8">
      <div className="flex flex-col md:flex-row gap-8">
        <div className="w-full md:w-1/3">
          <div className="bg-card rounded-lg shadow p-6">
            <div className="flex flex-col items-center">
              {creator.avatarUrl ? (
                <img
                  src={creator.avatarUrl}
                  alt={creator.creator_channel_name}
                  className="w-24 h-24 rounded-full object-cover mb-4"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <span className="text-2xl">👤</span>
                </div>
              )}
              <h1 className="text-2xl font-bold">
                {creator.creator_channel_name}
              </h1>
              <p className="text-muted-foreground mt-2 text-center">
                {creator.creator_channel_description}
              </p>

              {/* Follow button - show different version for guest users */}
              {user && user.id !== -1 ? (
                <Button
                  onClick={handleFollowClick}
                  className="mt-4 w-full"
                  variant={isFollowing ? "outline" : "default"}
                  disabled={
                    followMutation.isPending || unfollowMutation.isPending
                  }
                >
                  {isFollowing ? "Unfollow Creator" : "Follow Creator"}
                </Button>
              ) : (
                <Button
                  onClick={() => navigate(`/login?ref=${encodeURIComponent(window.location.pathname)}`)}
                  className="mt-4 w-full"
                >
                  Login to Follow
                </Button>
              )}

              {/* Social links */}
              <div className="flex gap-4 mt-6">
                {creator.creator_channel_youtube && (
                  <a
                    href={creator.creator_channel_youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-red-600"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6"
                      fill="currentColor"
                    >
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </a>
                )}
                {creator.creator_channel_tiktok && (
                  <a
                    href={creator.creator_channel_tiktok}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-black"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6"
                      fill="currentColor"
                    >
                      <path d="M19.321 5.562a5.122 5.122 0 0 1-3.414-1.267 5.111 5.111 0 0 1-1.655-3.285h-3.466v13.329c0 1.556-1.261 2.816-2.816 2.816a2.817 2.817 0 0 1-2.817-2.816 2.817 2.817 0 0 1 2.817-2.816c.193 0 .381.019.562.052v-3.496a6.293 6.293 0 0 0-.562-.025A6.313 6.313 0 0 0 2 14.357a6.313 6.313 0 0 0 6.307 6.307 6.313 6.313 0 0 0 6.307-6.307V9.07c1.396.998 3.088 1.578 4.707 1.578v-3.496c0-1.33 0-1.59 0-1.59Z" />
                    </svg>
                  </a>
                )}
                {creator.creator_channel_instagram && (
                  <a
                    href={creator.creator_channel_instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-pink-600"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="w-6 h-6"
                      fill="currentColor"
                    >
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
                    </svg>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="w-full md:w-2/3">
          <h2 className="text-xl font-bold mb-4">Creator Casts</h2>

          {castsLoading ? (
            <div>Loading casts...</div>
          ) : creatorCasts && creatorCasts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {creatorCasts.map((cast) => (
                <div
                  key={cast.id}
                  className="bg-card rounded-lg shadow overflow-hidden"
                >
                  <a href={`/casts/${cast.id}`}>
                    {cast.thumbnailUrl && (
                      <img
                        src={cast.thumbnailUrl}
                        alt={cast.title}
                        className="w-full h-48 object-cover"
                      />
                    )}
                    <div className="p-4">
                      <h3 className="font-bold">{cast.title}</h3>
                      <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                        {cast.description}
                      </p>
                    </div>
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div>No casts found for this creator.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export { CreatorDetailPage };
