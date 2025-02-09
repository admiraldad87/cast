import { useCasts } from '@/hooks/use-casts';
import CastCard from '@/components/casts/cast-card';
import { Button } from '@/components/ui/button';
import { LayoutGrid, List, Clock, Shuffle } from 'lucide-react';
import { useState } from 'react';
import Masonry from 'react-masonry-css';
import { cn } from '@/lib/utils';

const breakpointColumns = {
  default: 3,
  1536: 3,
  1280: 3,
  1024: 2,
  768: 2,
  640: 1
};

export default function Home() {
  const [sortMode, setSortMode] = useState<'latest' | 'random'>('latest');
  const { casts, isLoading } = useCasts({ sort: sortMode });
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 relative">
      {/* Nature-themed animated background */}
      <div className="fixed inset-0 pointer-events-none select-none text-[#4D9395]/20 overflow-hidden -z-10">
        {Array.from({ length: 25 }, (_, i) => ({
          id: i,
          Element: [Clock, LayoutGrid, List, Shuffle][Math.floor(Math.random() * 4)],
          position: {
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
          },
          size: 16 + Math.random() * 64,
          delay: Math.random() * 2,
          duration: 0.3 + Math.random() * 0.7,
        })).map(({ id, Element, position, size, delay, duration }) => (
          <div
            key={id}
            style={{
              position: 'absolute',
              ...position,
              opacity: 0,
            }}
            className={cn(
              "motion-safe:animate-fade-in",
              "transition-all duration-500",
              "transform-gpu"
            )}
          >
            <Element style={{ width: size, height: size }} />
          </div>
        ))}
      </div>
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
              <Clock className="h-4 w-4" /> : 
              <Shuffle className="h-4 w-4" />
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