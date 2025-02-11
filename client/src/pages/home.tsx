import { useCasts } from '@/hooks/use-casts';
import CastCard from '@/components/casts/cast-card';
import { Button } from '@/components/ui/button';
import { LayoutGrid, List, Clock, Shuffle } from 'lucide-react';
import { useState } from 'react';
import Masonry from 'react-masonry-css';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';

const breakpointColumns = {
  default: 3,
  1536: 3,
  1280: 3,
  1024: 2,
  768: 2,
  640: 1
};

export default function Home() {
  const [sortMode, setSortMode] = useState<'latest' | 'random'>('random');
  const { casts, isLoading, error } = useCasts({ sort: sortMode });
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <p className="text-red-500 mb-4">Failed to load casts</p>
        <Button variant="outline" onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 relative w-full max-w-[min(calc(100vw-32px-256px-256px),1200px)] mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary">Casts</h1>
        </div>
        <div className="hidden md:flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setSortMode(sortMode === 'latest' ? 'random' : 'latest')}
          >
            {sortMode === 'latest' ? 
              <Shuffle className="h-4 w-4" /> : 
              <Clock className="h-4 w-4" />
            }
          </Button>
          <Button
            variant={viewMode === 'grid' ? 'default' : 'outline'}
            size="icon"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'outline'}
            size="icon"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="grid gap-6 grid-cols-1">
          {casts?.map((cast) => (
            <CastCard key={cast.id} cast={cast} />
          ))}
        </div>
      ) : (
        <Masonry
          breakpointCols={breakpointColumns}
          className="flex -ml-6 w-auto"
          columnClassName="pl-6 bg-clip-padding"
        >
          {casts?.map((cast) => (
            <div 
              key={cast.id} 
              className="mb-6 break-inside-avoid"
            >
              <CastCard
                cast={cast}
                className="h-full bg-white border shadow-sm hover:shadow-md transition-shadow duration-200"
              />
            </div>
          ))}
        </Masonry>
      )}
    </div>
  );
}