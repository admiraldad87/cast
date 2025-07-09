import { useCasts } from "@/hooks/use-casts";
import CastCard from "@/components/casts/cast-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  LayoutGrid, 
  List, 
  Clock, 
  Shuffle, 
  TrendingUp, 
  MapPin, 
  Fish, 
  Users, 
  Award, 
  Waves,
  Sun,
  Cloud,
  Droplets,
  Wind,
  ArrowRight,
  Star,
  Calendar,
  Activity,
  Target,
  ChevronRight,
  Play,
  Zap,
  Globe
} from "lucide-react";
import { useState, useEffect } from "react"; 
import Masonry from "react-masonry-css";
import { useIsMobile } from "@/hooks/use-mobile";
import HomeFavoritedCreeks from "@/components/creeks/home-favorited-creeks";
import PopularCreeks from "@/components/creeks/popular-creeks";
import TrendingTopics from "@/components/home/trending-topics";
import FeaturedContent from "@/components/home/featured-content";
import CommunityHighlights from "@/components/home/community-highlights";
import { useUser } from "@/hooks/use-user";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";

const breakpointColumns = {
  default: 3,
  1536: 3,
  1280: 3,
  1024: 2,
  768: 2,
  640: 1,
  480: 1,
};

export default function Home() {
  const [sortMode, setSortMode] = useState<"latest" | "random">("random");
  const { casts, isLoading } = useCasts({ sort: sortMode });
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [displayedCasts, setDisplayedCasts] = useState(6);
  const [activeTab, setActiveTab] = useState("overview");
  const isMobile = useIsMobile();

  // Get the actual user state
  const { user, isLoading: isUserLoading, isLoggedIn } = useUser();
  const userId = isLoggedIn && user?.id ? user.id : null;

  // Fetch dashboard stats
  const { data: stats } = useQuery({
    queryKey: ['/api/stats/overview'],
    enabled: true,
  });

  // Fetch weather alerts for hero section
  const { data: weatherAlerts } = useQuery({
    queryKey: ['/api/weather-enhanced/alerts'],
    enabled: true,
  });
  
  // Effect to change viewMode based on mobile state
  useEffect(() => {
    if (isMobile || window.innerWidth < 768) {
      setViewMode("list");
    } else {
      setViewMode("grid");
    }
  }, [isMobile]);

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

  return (
    <div className="relative w-full min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      
      {/* Hero Section */}
      <div className="relative">
        {/* Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-100 rounded-full opacity-50 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-green-100 rounded-full opacity-50 blur-3xl" />
        </div>
        
        {/* Hero Content */}
        <div className="relative px-4 py-16 md:py-24">
          <div className="max-w-7xl mx-auto">
            
            {/* Weather Alert Banner */}
            {weatherAlerts?.alerts && weatherAlerts.alerts.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl p-4 shadow-lg"
              >
                <div className="flex items-center gap-3">
                  <Cloud className="h-5 w-5" />
                  <span className="font-semibold">Weather Alert:</span>
                  <span>
                    {weatherAlerts.alerts[0].event} affecting {weatherAlerts.alerts.length} {weatherAlerts.alerts.length === 1 ? 'area' : 'areas'} - Find out more!
                  </span>
                  <Button size="sm" variant="secondary" className="ml-auto">
                    <Link href="/weather">View Details</Link>
                  </Button>
                </div>
              </motion.div>
            )}

            <div className="grid lg:grid-cols-2 gap-12 items-center">
              
              {/* Left Column - Welcome & Stats */}
              <motion.div 
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="space-y-8"
              >
                <div>
                  <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent mb-4">
                    Welcome to OurCasts
                  </h1>
                  <p className="text-xl text-gray-600 leading-relaxed mb-8">
                    The premier fishing community platform where anglers share stories, 
                    track water conditions, and discover the best fishing spots.
                  </p>
                  
                  {!isLoggedIn && (
                    <div className="flex gap-4 mb-8">
                      <Button size="lg" className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800">
                        <Link href="/login">Join Community</Link>
                      </Button>
                      <Button size="lg" variant="outline">
                        <Link href="/creators">Explore</Link>
                      </Button>
                    </div>
                  )}
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Users className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{stats?.users || "8"}</div>
                    <div className="text-sm text-gray-600">Anglers</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Fish className="h-6 w-6 text-green-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{stats?.casts || "155"}</div>
                    <div className="text-sm text-gray-600">Casts</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Waves className="h-6 w-6 text-blue-500 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">{stats?.creeks || "768"}</div>
                    <div className="text-sm text-gray-600">Creeks</div>
                  </motion.div>
                  
                  <motion.div 
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Activity className="h-6 w-6 text-purple-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">Live</div>
                    <div className="text-sm text-gray-600">Updates</div>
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
                        <div className="p-3 bg-blue-100 rounded-xl">
                          <MapPin className="h-6 w-6 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">Creek Conditions</h3>
                          <p className="text-sm text-gray-600">Real-time water levels and fishing conditions</p>
                        </div>
                        <Button variant="ghost" size="sm">
                          <Link href="/creeks" className="flex items-center gap-2">
                            Explore <ChevronRight className="h-4 w-4" />
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-green-100 rounded-xl">
                          <Fish className="h-6 w-6 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">Share Your Catch</h3>
                          <p className="text-sm text-gray-600">Document your fishing adventures</p>
                        </div>
                        <Button variant="ghost" size="sm">
                          <Link href="/add-cast" className="flex items-center gap-2">
                            Share <ChevronRight className="h-4 w-4" />
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-100 rounded-xl">
                          <Sun className="h-6 w-6 text-purple-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">Weather Alerts</h3>
                          <p className="text-sm text-gray-600">Stay informed about conditions</p>
                        </div>
                        <Button variant="ghost" size="sm">
                          <Link href="/weather" className="flex items-center gap-2">
                            Check <ChevronRight className="h-4 w-4" />
                          </Link>
                        </Button>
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
            <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:grid-cols-4 mb-8">
              <TabsTrigger value="overview" className="flex items-center gap-2">
                <Globe className="h-4 w-4" />
                <span className="hidden sm:inline">Overview</span>
              </TabsTrigger>
              <TabsTrigger value="creeks" className="flex items-center gap-2">
                <Waves className="h-4 w-4" />
                <span className="hidden sm:inline">Creeks</span>
              </TabsTrigger>
              <TabsTrigger value="casts" className="flex items-center gap-2">
                <Fish className="h-4 w-4" />
                <span className="hidden sm:inline">Latest Casts</span>
              </TabsTrigger>
              <TabsTrigger value="community" className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Community</span>
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-8">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid lg:grid-cols-3 gap-6"
              >
                
                {/* Featured Casts Preview */}
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-primary" />
                        Trending Casts
                      </CardTitle>
                      <Button variant="ghost" size="sm">
                        <Link href="#casts" onClick={() => setActiveTab("casts")}>View All</Link>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      {casts?.slice(0, 3).map((cast) => (
                        <motion.div 
                          key={cast.id}
                          whileHover={{ scale: 1.02 }}
                          className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                          onClick={() => window.open(cast.url, '_blank')}
                        >
                          <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                            {cast.thumbnailUrl ? (
                              <img 
                                src={cast.thumbnailUrl} 
                                alt={cast.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  // Fallback to gradient with fish icon if thumbnail fails to load
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  target.nextElementSibling?.classList.remove('hidden');
                                }}
                              />
                            ) : null}
                            <div className={`w-full h-full bg-gradient-to-br from-blue-400 to-green-400 rounded-lg flex items-center justify-center ${cast.thumbnailUrl ? 'hidden' : ''}`}>
                              <Fish className="h-8 w-8 text-white" />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-gray-900 line-clamp-1">{cast.title}</h4>
                            <p className="text-sm text-gray-600 line-clamp-2">{cast.description}</p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                              <span className="flex items-center gap-1">
                                <Star className="h-3 w-3" />
                                {cast.likes || 0}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(cast.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Stats & Actions */}
                <div className="space-y-6">
                  {/* Today's Highlights */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Zap className="h-5 w-5 text-yellow-600" />
                        Today's Highlights
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">New Casts</span>
                        <Badge variant="secondary">+12</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Active Creeks</span>
                        <Badge variant="secondary">234</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Weather Alerts</span>
                        <Badge variant={weatherAlerts?.alerts?.length > 0 ? "destructive" : "secondary"}>
                          {weatherAlerts?.alerts?.length || 0}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Quick Actions */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Button className="w-full justify-start" variant="outline">
                        <Link href="/add-cast" className="flex items-center gap-2">
                          <Fish className="h-4 w-4" />
                          Share a Cast
                        </Link>
                      </Button>
                      <Button className="w-full justify-start" variant="outline">
                        <Link href="/creeks" className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          Find Creeks
                        </Link>
                      </Button>
                      <Button className="w-full justify-start" variant="outline">
                        <Link href="/weather" className="flex items-center gap-2">
                          <Cloud className="h-4 w-4" />
                          Check Weather
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            </TabsContent>

            {/* Creeks Tab */}
            <TabsContent value="creeks" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {isLoggedIn && userId !== null ? (
                  <HomeFavoritedCreeks userId={userId} />
                ) : (
                  <PopularCreeks />
                )}
              </motion.div>
            </TabsContent>

            {/* Casts Tab */}
            <TabsContent value="casts" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Community Casts</h2>
                    <p className="text-gray-600">Discover amazing fishing stories from our community</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setSortMode(sortMode === "latest" ? "random" : "latest")}
                    >
                      {sortMode === "latest" ? <Shuffle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant={viewMode === "grid" ? "default" : "outline"}
                      size="icon"
                      onClick={() => setViewMode("grid")}
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === "list" ? "default" : "outline"}
                      size="icon"
                      onClick={() => setViewMode("list")}
                    >
                      <List className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {viewMode === "list" ? (
                  <div className="grid gap-6 grid-cols-1">
                    {casts?.slice(0, displayedCasts).map((cast) => <CastCard key={cast.id} cast={cast} />)}
                  </div>
                ) : (
                  <Masonry
                    breakpointCols={{
                      default: 3,
                      1536: 3,
                      1280: 3,
                      1024: 2,
                      768: 2,
                      640: 1,
                      480: 1,
                    }}
                    className="flex -ml-6 w-auto"
                    columnClassName="pl-6 bg-clip-padding"
                  >
                    {casts?.slice(0, displayedCasts).map((cast) => (
                      <div key={cast.id} className="mb-6 break-inside-avoid">
                        <CastCard
                          cast={cast}
                          className="h-full bg-white border shadow-sm hover:shadow-md transition-shadow duration-200"
                        />
                      </div>
                    ))}
                  </Masonry>
                )}

                {casts && casts.length > displayedCasts && (
                  <div className="flex justify-center mt-8">
                    <Button 
                      onClick={() => setDisplayedCasts(prev => prev + 6)}
                      variant="outline"
                      size="lg"
                      className="px-8 py-2"
                    >
                      Load More Casts
                    </Button>
                  </div>
                )}
              </motion.div>
            </TabsContent>

            {/* Community Tab */}
            <TabsContent value="community" className="space-y-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                <TrendingTopics />
                <FeaturedContent />
                <CommunityHighlights />
              </motion.div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
