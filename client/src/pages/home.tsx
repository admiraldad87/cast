import { useCasts } from "@/hooks/use-casts";
import CastCard from "@/components/casts/cast-card";
import { Button } from "@/components/ui/button";
import { LayoutGrid, List, Clock, Shuffle } from "lucide-react";
import { useState, useEffect } from "react"; 
import Masonry from "react-masonry-css";
import { useIsMobile } from "@/hooks/use-mobile";
import HomeFavoritedCreeks from "@/components/creeks/home-favorited-creeks";
import PopularCreeks from "@/components/creeks/popular-creeks";
import TrendingTopics from "@/components/home/trending-topics";
import FeaturedContent from "@/components/home/featured-content";
import CommunityHighlights from "@/components/home/community-highlights";
import { useUser } from "@/hooks/use-user";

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
  const [displayedCasts, setDisplayedCasts] = useState(13);
  const isMobile = useIsMobile();

  // Get the actual user state
  const { user, isLoading: isUserLoading, isLoggedIn } = useUser();
  const userId = isLoggedIn && user?.id ? user.id : null;
  
  // Effect to change viewMode based on mobile state
  useEffect(() => {
    if (isMobile || window.innerWidth < 768) {
      // Adjust the condition based on your tablet breakpoint
      setViewMode("list");
    } else {
      setViewMode("grid"); // Set to your preferred default mode for non-mobile
    }
  }, [isMobile]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-full mx-auto">
      {/* Creek Sections - Show favorites for logged in users, popular for guests only */}
      <div className="px-4 mb-6">
        {isLoggedIn && userId !== null ? (
          <HomeFavoritedCreeks userId={userId} />
        ) : (
          <PopularCreeks />
        )}
      </div>

      {/* Main Content Grid - Inspired by major media sites */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 px-4">
        
        {/* Left Column - Main Content */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Casts Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-primary">Latest Casts</h1>
                <p className="text-muted-foreground text-sm mt-1">Discover the best fishing content from our community</p>
              </div>
              <div className="hidden md:flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() =>
                    setSortMode(sortMode === "latest" ? "random" : "latest")
                  }
                >
                  {sortMode === "latest" ? (
                    <Shuffle className="h-4 w-4" />
                  ) : (
                    <Clock className="h-4 w-4" />
                  )}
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
                  default: 2, // Adjusted for 3-column layout
                  1536: 2,
                  1280: 2,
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

            {/* Load More Button */}
            {casts && casts.length > displayedCasts && (
              <div className="flex justify-center mt-8 mb-6">
                <Button 
                  onClick={() => setDisplayedCasts(prev => prev + 10)}
                  variant="outline"
                  size="lg"
                  className="px-8 py-2"
                >
                  Load More Casts
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar - Engaging Content */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Trending Topics */}
          <TrendingTopics />
          
          {/* Featured Content */}
          <FeaturedContent />
          
          {/* Community Highlights */}
          <CommunityHighlights />
          
        </div>
      </div>
    </div>
  );
}
