import { useCasts } from "@/hooks/use-casts";
import CastCard from "@/components/casts/cast-card";
import { Button } from "@/components/ui/button";
import { LayoutGrid, List, Clock, Shuffle } from "lucide-react";
import { useState, useEffect } from "react"; // Add useEffect
import Masonry from "react-masonry-css";
import { useIsMobile } from "@/hooks/use-mobile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link } from "wouter";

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
  const isMobile = useIsMobile();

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
    <div class="space-y-6 relative w-full max-w-full mx-auto px-4 sm:max-w-[min(calc(100vw-32px-256px-256px), 1200px)]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary">Casts</h1>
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
          {casts?.map((cast) => <CastCard key={cast.id} cast={cast} />)}
        </div>
      ) : (
        <Masonry
          breakpointCols={{
            default: 3,
            1500: 2,
            1310: 2,
            768: 2,
            640: 1,
            480: 1,
          }}
          className="flex -ml-6 w-auto"
          columnClassName="pl-6 bg-clip-padding"
        >
          {casts?.map((cast) => (
            <div key={cast.id} className="mb-6 break-inside-avoid">
              <div className="relative">
                <CastCard
                  cast={cast}
                  className="h-full bg-white border shadow-sm hover:shadow-md transition-shadow duration-200"
                />
                {cast.creator && (
                  <Link href={`/creator/${cast.creator.id}`} className="absolute top-3 left-3 flex items-center gap-2 z-10">
                    <Avatar className="h-7 w-7 hover:opacity-80">
                      <AvatarImage src={cast.creator.avatarUrl} />
                      <AvatarFallback>{cast.creator.creator_channel_name?.[0] || '?'}</AvatarFallback>
                    </Avatar>
                    <span className="font-medium text-sm hover:text-primary transition-colors">
                      {cast.creator.creator_channel_name}
                    </span>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </Masonry>
      )}
    </div>
  );
}
