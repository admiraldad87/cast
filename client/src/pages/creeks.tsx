import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SimplePagination } from "@/components/ui/pagination";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  HeartIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  AlertTriangle,
  AlertCircle,
  Search,
  MapPin,
  Waves,
  TrendingUp,
  Star,
  Filter,
  Globe,
  Fish,
  Activity,
  Droplets,
  Wind,
  Sun,
  Cloud,
  Calendar,
  Users,
  BarChart3,
  Target,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCreeks, useRefreshCreekData } from "@/hooks/use-creeks";
import { useCreekSearch, useCounties } from "@/hooks/use-creek-search";
import {
  useCreekFavorite,
  useToggleFavorite,
  useBatchCreekFavorites,
  useCreekFavorites,
} from "@/hooks/use-creek-favorites";
import { useUser } from "@/hooks/use-user";
import { Link } from "wouter";
import { motion } from "framer-motion";
import FavoritedCreeks from "@/components/creeks/favorited-creeks";
import CreekWeatherIcon from "@/components/creeks/creek-weather-icon";
import { createCreekUrl } from "@/utils/url-helpers";

// Context to provide batch favorites data to all CreekCard components
import { createContext, useContext } from "react";

// Create a context for favorite status
type FavoriteStatusContext = {
  favorites: Record<
    number,
    { creekId: number; isFavorite: boolean; favoriteId: number | null }
  > | null;
  isLoading: boolean;
};

const FavoriteStatusContext = createContext<FavoriteStatusContext>({
  favorites: null,
  isLoading: false,
});

export default function CreeksPage() {
  const { toast } = useToast();
  const { user, isLoggedIn } = useUser();

  // Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedState, setSelectedState] = useState<string | undefined>(
    undefined,
  );
  const [selectedCounty, setSelectedCounty] = useState<number | undefined>(
    undefined,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState("explore");
  const limit = 10;

  // Debounce search query to avoid excessive API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 1000);

    return () => {
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // User information
  const userId = isLoggedIn && user?.id ? user.id : 4;

  // Data fetching
  const { data: countiesData } = useCounties(selectedState);
  const counties = countiesData?.counties || [];

  // Always use these hardcoded state options
  const stateOptions = [
    { code: "OH", name: "Ohio" },
    { code: "IN", name: "Indiana" },
    { code: "KY", name: "Kentucky" },
    { code: "TN", name: "Tennessee" },
    { code: "PA", name: "Pennsylvania" },
  ];

  const { data: searchResults, isLoading: searchLoading } = useCreekSearch({
    query: debouncedSearchQuery,
    stateCode: selectedState,
    countyId: selectedCounty,
    page: currentPage,
    limit,
  });

  // For simple list view (keep for compatibility)
  const { data: creeks, isLoading: creeksLoading } = useCreeks();

  // Display creek data - computed once per render
  const creeksToDisplay = useMemo(
    () => searchResults?.creeks || creeks || [],
    [searchResults, creeks],
  );

  // Extract creek IDs for batch favorite query
  const creekIds = useMemo(
    () => creeksToDisplay.map((creek: any) => creek.id),
    [creeksToDisplay],
  );

  // Use batch favorite query instead of individual queries
  const { data: batchFavorites, isLoading: favoritesLoading } =
    useBatchCreekFavorites(creekIds, userId);

  // Fetch stats for dashboard
  const { data: stats } = useQuery({
    queryKey: ["/api/stats/overview"],
    enabled: true,
  });

  // Fetch weather alerts for hero section
  const { data: weatherAlerts } = useQuery({
    queryKey: ["/api/weather-enhanced/alerts"],
    enabled: true,
  });

  // Helper function to convert state names to abbreviations
  const convertStateNameToAbbrev = (stateName: string): string | null => {
    const stateMap: Record<string, string> = {
      Ohio: "OH",
      Indiana: "IN",
      Kentucky: "KY",
      Tennessee: "TN",
      Pennsylvania: "PA",
      "West Virginia": "WV",
      Michigan: "MI",
      Illinois: "IL",
    };
    return stateMap[stateName] || null;
  };

  // Get unique states from current creek results for pooled weather alerts
  const currentStates = useMemo(() => {
    const stateSet = new Set<string>();
    if (creeksToDisplay?.length) {
      creeksToDisplay.forEach((creek) => {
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
    queryKey: ["weather-alerts-pooled", currentStates],
    queryFn: async () => {
      if (currentStates.length === 0) return {};

      const alertsByState: Record<string, any[]> = {};

      // Fetch alerts for each state sequentially to avoid rate limits
      for (const state of currentStates) {
        try {
          const response = await fetch(
            `/api/weather-enhanced/alerts/state/${state}`,
          );
          if (response.ok) {
            const data = await response.json();
            alertsByState[state] = data.alerts || [];
          } else {
            console.warn(
              `Failed to fetch alerts for ${state}: ${response.status}`,
            );
            alertsByState[state] = [];
          }
        } catch (error) {
          console.warn(`Failed to fetch alerts for ${state}:`, error);
          alertsByState[state] = [];
        }

        // Add small delay between requests to respect rate limits
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      return alertsByState;
    },
    enabled: currentStates.length > 0,
    staleTime: 30 * 60 * 1000, // 30 minutes cache
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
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
        setLoadingPercentage((prev) => {
          // Cap at 90% until actually loaded
          const newValue = prev + 2 * Math.random();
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
  const { data: favoritedCreekData, isLoading: isFavoritedCreeksLoading } =
    useCreekFavorites(userId);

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
            <p>
              The creek database is quite large and may take a moment to load.
            </p>
            <p className="mt-1">
              Your favorite creeks are available below for quick access.
            </p>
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
                No favorite creeks yet. Once the page loads, you can favorite
                creeks by tapping the heart icon.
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

  if (searchLoading || creeksLoading) {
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
                    {weatherAlerts.alerts[0].event} -{" "}
                    {weatherAlerts.alerts[0].areaDesc}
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
                    Creek Watch
                  </h1>
                  <p className="text-xl text-gray-600 leading-relaxed mb-8">
                    Discover, monitor, and track water conditions across 755+
                    creeks and rivers. Get real-time data, weather alerts, and
                    fishing insights.
                  </p>
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Waves className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">
                      {stats?.totalCreeks || "755"}
                    </div>
                    <div className="text-sm text-gray-600">Creeks</div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Activity className="h-6 w-6 text-green-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">Live</div>
                    <div className="text-sm text-gray-600">Updates</div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <Sun className="h-6 w-6 text-yellow-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">
                      {weatherAlerts?.alerts?.length || 0}
                    </div>
                    <div className="text-sm text-gray-600">Alerts</div>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="bg-white/60 backdrop-blur-sm rounded-xl p-4 text-center border border-white/20"
                  >
                    <MapPin className="h-6 w-6 text-purple-600 mx-auto mb-2" />
                    <div className="text-2xl font-bold text-gray-900">5</div>
                    <div className="text-sm text-gray-600">States</div>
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
                          <Target className="h-6 w-6 text-blue-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">
                            Find Perfect Conditions
                          </h3>
                          <p className="text-sm text-gray-600">
                            Search by location, water levels, and fishing
                            conditions
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-green-100 rounded-xl">
                          <Star className="h-6 w-6 text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">
                            Save Favorites
                          </h3>
                          <p className="text-sm text-gray-600">
                            Track your go-to fishing spots and get alerts
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-white/80 backdrop-blur-sm border-white/20 hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-purple-100 rounded-xl">
                          <BarChart3 className="h-6 w-6 text-purple-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">
                            Real-Time Data
                          </h3>
                          <p className="text-sm text-gray-600">
                            USGS water levels, flow rates, and fishability
                            scores
                          </p>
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
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:grid-cols-3 mb-8">
              <TabsTrigger
                value="favorites"
                className="flex items-center gap-2"
              >
                <Star className="h-4 w-4" />
                <span className="hidden sm:inline">My Favorites</span>
              </TabsTrigger>
              <TabsTrigger value="explore" className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">Explore</span>
              </TabsTrigger>
              <TabsTrigger value="trending" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                <span className="hidden sm:inline">Trending</span>
              </TabsTrigger>
            </TabsList>

            {/* Favorites Tab */}
            <TabsContent value="favorites" className="space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    Your Favorite Creeks
                  </h2>
                  <p className="text-gray-600">
                    Quick access to your saved fishing spots
                  </p>
                </div>

                {isLoggedIn ? (
                  <FavoritedCreeks userId={userId} />
                ) : (
                  <Card className="p-8 text-center">
                    <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      Sign In to Save Favorites
                    </h3>
                    <p className="text-gray-600 mb-4">
                      Create an account to save your favorite creeks and get
                      personalized alerts
                    </p>
                    <Button>
                      <Link href="/auth">Get Started</Link>
                    </Button>
                  </Card>
                )}
              </motion.div>
            </TabsContent>

            {/* Explore Tab */}
            <TabsContent value="explore" className="space-y-6">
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
                      Find Your Perfect Creek
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-0 space-y-6">
                    {/* State Selection */}
                    <div>
                      <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
                        <Globe className="h-4 w-4" />
                        Select State
                      </h3>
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
                            variant={
                              selectedState === state.code
                                ? "default"
                                : "outline"
                            }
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

                    {/* Search and County Filter */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
                          <Search className="h-4 w-4" />
                          Search Creeks
                        </h3>
                        <Input
                          placeholder="Search by name or ID..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full"
                        />
                      </div>

                      {selectedState && (
                        <div>
                          <h3 className="text-lg font-medium mb-3 flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            County Filter
                          </h3>
                          <Select
                            value={selectedCounty?.toString() || "all"}
                            onValueChange={(value) =>
                              setSelectedCounty(
                                value !== "all" ? parseInt(value) : undefined,
                              )
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="All Counties" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All Counties</SelectItem>
                              {counties?.map((county: any) => (
                                <SelectItem
                                  key={county.id}
                                  value={county.id.toString()}
                                >
                                  {county.countyName}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>

                    {/* Results Summary */}
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                      <span className="text-sm font-medium text-blue-900">
                        Found {creeksToDisplay.length} creek
                        {creeksToDisplay.length !== 1 ? "s" : ""}
                        {searchResults?.total &&
                          ` of ${searchResults.total} total`}
                      </span>
                      {searchQuery && (
                        <Badge variant="secondary">
                          Searching: "{searchQuery}"
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Creek Results */}
                <FavoriteStatusContext.Provider
                  value={{
                    favorites: batchFavorites || null,
                    isLoading: favoritesLoading,
                  }}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {creeksToDisplay.length === 0 ? (
                      <Card className="col-span-full p-8 text-center">
                        <Waves className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          No Creeks Found
                        </h3>
                        <p className="text-gray-600">
                          Try adjusting your search criteria or browse all
                          creeks
                        </p>
                      </Card>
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

                {/* Pagination */}
                {searchResults && totalPages > 1 && (
                  <div className="flex justify-center mt-8">
                    <SimplePagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={handlePageChange}
                    />
                  </div>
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
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    Trending Creeks
                  </h2>
                  <p className="text-gray-600">
                    Popular fishing spots and recent activity
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Trending Content */}
                  <Card className="lg:col-span-2 p-6">
                    <CardHeader className="px-0 pt-0">
                      <CardTitle className="flex items-center gap-2">
                        <Fish className="h-5 w-5" />
                        Most Active This Week
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-0">
                      <FavoriteStatusContext.Provider
                        value={{
                          favorites: batchFavorites || null,
                          isLoading: favoritesLoading,
                        }}
                      >
                        <div className="grid gap-4">
                          {creeksToDisplay.slice(0, 6).map((creek: any) => (
                            <CreekCard
                              key={creek.id}
                              creek={creek}
                              userId={userId}
                              pooledAlerts={getAlertsForCreek(creek)}
                            />
                          ))}
                        </div>
                      </FavoriteStatusContext.Provider>
                    </CardContent>
                  </Card>

                  {/* Sidebar Stats */}
                  <div className="space-y-4">
                    <Card className="p-6">
                      <CardHeader className="px-0 pt-0">
                        <CardTitle className="flex items-center gap-2">
                          <Activity className="h-5 w-5" />
                          Activity Overview
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="px-0 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            Active Monitoring
                          </span>
                          <Badge variant="secondary">755 Creeks</Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            Weather Alerts
                          </span>
                          <Badge
                            variant={
                              weatherAlerts?.alerts?.length > 0
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {weatherAlerts?.alerts?.length || 0} Active
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            States Covered
                          </span>
                          <Badge variant="secondary">5 States</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="p-6">
                      <CardHeader className="px-0 pt-0">
                        <CardTitle>Quick Links</CardTitle>
                      </CardHeader>
                      <CardContent className="px-0 space-y-3">
                        <Button
                          className="w-full justify-start"
                          variant="outline"
                        >
                          <Link
                            href="/weather"
                            className="flex items-center gap-2"
                          >
                            <Cloud className="h-4 w-4" />
                            Weather Alerts
                          </Link>
                        </Button>
                        <Button
                          className="w-full justify-start"
                          variant="outline"
                        >
                          <Link
                            href="/add-cast"
                            className="flex items-center gap-2"
                          >
                            <Fish className="h-4 w-4" />
                            Share a Catch
                          </Link>
                        </Button>
                        <Button
                          className="w-full justify-start"
                          variant="outline"
                        >
                          <Link
                            href="/creators"
                            className="flex items-center gap-2"
                          >
                            <Users className="h-4 w-4" />
                            Follow Creators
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

function CreekCard({
  creek,
  userId,
  pooledAlerts = [],
}: {
  creek: any;
  userId: number;
  pooledAlerts?: any[];
}) {
  // Get favorites data from context
  const { favorites, isLoading: favoritesLoading } = useContext(
    FavoriteStatusContext,
  );

  // Get this creek's favorite status from the batch results
  const favoriteStatus = useMemo(() => {
    if (!favorites) return { isFavorite: false };
    return (
      favorites[creek.id] || {
        isFavorite: false,
        creekId: creek.id,
        favoriteId: null,
      }
    );
  }, [favorites, creek.id]);

  // Fallback to individual query if needed (useful for other pages)
  const { data: individualFavoriteStatus } = useCreekFavorite(
    creek.id,
    favorites ? undefined : userId, // Only run if no batch data is available
  );

  // Use data from batch or individual query
  const finalFavoriteStatus = favorites
    ? favoriteStatus
    : individualFavoriteStatus;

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
    const severity = alert.severity?.toLowerCase() || "moderate";

    // Use proper const declarations to avoid hoisting issues
    const alertStyles = (() => {
      if (severity === "extreme" || severity === "severe") {
        return {
          bgColor: "bg-red-500",
          textColor: "text-white",
          icon: <AlertTriangle className="h-4 w-4" />,
        };
      } else if (severity === "moderate") {
        return {
          bgColor: "bg-yellow-500",
          textColor: "text-white",
          icon: <AlertCircle className="h-4 w-4" />,
        };
      } else {
        return {
          bgColor: "bg-orange-500",
          textColor: "text-white",
          icon: <AlertCircle className="h-4 w-4" />,
        };
      }
    })();

    const { bgColor, textColor, icon } = alertStyles;

    return {
      content: `${alert.event}`,
      tooltip: `${alert.headline} - Valid until ${new Date(alert.expires).toLocaleDateString()}`,
      className: `${bgColor} ${textColor} inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full`,
      icon: icon,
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
                variant={
                  finalFavoriteStatus?.isFavorite ? "default" : "outline"
                }
                onClick={handleToggleFavorite}
                className={
                  finalFavoriteStatus?.isFavorite
                    ? "text-white bg-blue-500 hover:bg-blue-600"
                    : ""
                }
                title={
                  finalFavoriteStatus?.isFavorite
                    ? "Remove from favorites"
                    : "Add to favorites"
                }
              >
                <HeartIcon
                  className={`h-4 w-4 ${finalFavoriteStatus?.isFavorite ? "fill-current" : ""}`}
                />
              </Button>
            </div>

            {/* Desktop header - hidden on mobile */}
            <div className="hidden md:block">
              <h2 className="text-2xl font-semibold">{creek.name}</h2>
              <p className="text-muted-foreground">USGS ID: {creek.usgsId}</p>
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
                variant={
                  finalFavoriteStatus?.isFavorite ? "default" : "outline"
                }
                onClick={handleToggleFavorite}
                className={
                  finalFavoriteStatus?.isFavorite
                    ? "text-white bg-blue-500 hover:bg-blue-600"
                    : ""
                }
                title={
                  finalFavoriteStatus?.isFavorite
                    ? "Remove from favorites"
                    : "Add to favorites"
                }
              >
                <HeartIcon
                  className={`h-4 w-4 ${finalFavoriteStatus?.isFavorite ? "fill-current" : ""}`}
                />
              </Button>
            </div>

            <div className="flex flex-col items-center">
              {(() => {
                const alertBadge = getWeatherAlertBadge();
                if (alertBadge) {
                  return (
                    <>
                      <span className="text-sm text-muted-foreground">
                        Weather Alert
                      </span>
                      <div
                        className="flex items-center justify-center mt-1"
                        title={alertBadge.tooltip}
                      >
                        <Badge className={alertBadge.className}>
                          {alertBadge.icon}
                          <span className="ml-1 text-xs font-medium">
                            {alertBadge.content}
                          </span>
                        </Badge>
                      </div>
                    </>
                  );
                } else {
                  return (
                    <>
                      <span className="text-sm text-muted-foreground">
                        Conditions
                      </span>
                      <div className="flex items-center justify-center mt-1">
                        <CreekWeatherIcon
                          metadata={creek.metadata}
                          baselineDepth={
                            creek.baselineDepth
                              ? parseFloat(creek.baselineDepth)
                              : null
                          }
                          baselineFlow={
                            creek.baselineFlow
                              ? parseFloat(creek.baselineFlow)
                              : null
                          }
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
            const depthSeries = creek.metadata?.value?.timeSeries?.find(
              (series: any) =>
                series?.variable?.variableCode?.[0]?.value === "00065",
            );
            const flowSeries = creek.metadata?.value?.timeSeries?.find(
              (series: any) =>
                series?.variable?.variableCode?.[0]?.value === "00060",
            );

            const currentDepth = depthSeries?.values?.[0]?.value?.[0]?.value
              ? parseFloat(depthSeries.values[0].value[0].value)
              : null;
            const currentFlow = flowSeries?.values?.[0]?.value?.[0]?.value
              ? parseFloat(flowSeries.values[0].value[0].value)
              : null;

            const baselineDepth = creek.baselineDepth
              ? parseFloat(String(creek.baselineDepth))
              : null;
            const baselineFlow = creek.baselineFlow
              ? parseFloat(String(creek.baselineFlow))
              : null;

            // Calculate status
            const depthPercentage =
              currentDepth && baselineDepth
                ? Math.round((currentDepth / baselineDepth) * 100)
                : null;

            const getDepthStatus = () => {
              if (!depthPercentage) return "unknown";
              if (depthPercentage > 120) return "high";
              if (depthPercentage < 80) return "low";
              return "normal";
            };

            const depthStatus = getDepthStatus();

            if (currentDepth || currentFlow) {
              return (
                <div className="bg-muted/30 rounded-lg p-3">
                  <div className="text-sm font-medium text-muted-foreground mb-2">
                    Current Conditions
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {currentDepth && (
                      <div className="bg-white rounded border p-2 text-center">
                        <div className="text-xs text-muted-foreground">
                          Depth
                        </div>
                        <div
                          className={`text-lg font-bold ${
                            depthStatus === "high"
                              ? "text-blue-600"
                              : depthStatus === "normal"
                                ? "text-green-600"
                                : depthStatus === "low"
                                  ? "text-orange-600"
                                  : "text-gray-600"
                          }`}
                        >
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
                        <div className="text-xs text-muted-foreground">
                          Flow
                        </div>
                        <div className="text-lg font-bold text-emerald-600">
                          {currentFlow.toFixed(1)} cfs
                        </div>
                        {currentFlow && baselineFlow && (
                          <div className="text-xs text-muted-foreground">
                            {Math.round((currentFlow / baselineFlow) * 100)}%
                            baseline
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Fishing Conditions Indicator */}
                  {depthStatus !== "unknown" && (
                    <div className="mt-2 text-center">
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          depthStatus === "high"
                            ? "border-blue-200 text-blue-700 bg-blue-50"
                            : depthStatus === "normal"
                              ? "border-green-200 text-green-700 bg-green-50"
                              : "border-orange-200 text-orange-700 bg-orange-50"
                        }`}
                      >
                        {depthStatus === "high"
                          ? "🌊 High Water"
                          : depthStatus === "normal"
                            ? "✓ Good Conditions"
                            : "⚠️ Low Water"}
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
              <span className="block text-sm text-muted-foreground">
                Last Updated
              </span>
              <span className="text-sm">
                {new Date(creek.lastUpdated).toLocaleString()}
              </span>
            </div>
            <div>
              <span className="block text-sm text-muted-foreground">
                Status
              </span>
              <Badge variant={creek.active ? "default" : "secondary"}>
                {creek.active ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="md:hidden">
              <span className="block text-sm text-muted-foreground">
                USGS ID
              </span>
              <span className="text-sm">{creek.usgsId}</span>
            </div>
          </div>
        </div>

        {creek.county && (
          <div className="mt-2">
            <span className="block text-sm text-muted-foreground">County</span>
            <span>
              {creek.county.countyName}, {creek.county.stateName}
            </span>
          </div>
        )}

        <div className="flex justify-between mt-4">
          <Button
            onClick={() =>
              window.open(
                `https://waterdata.usgs.gov/monitoring-location/${creek.usgsId}`,
                "_blank",
              )
            }
            variant="outline"
            size="sm"
          >
            <ExternalLinkIcon className="h-4 w-4 mr-2" />
            View USGS Data
          </Button>

          <Link href={createCreekUrl(creek)} className="inline-block">
            <Button variant="ghost" size="sm">
              Show Details
              <ChevronRightIcon className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
