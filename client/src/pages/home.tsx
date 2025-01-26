import { useCasts } from '@/hooks/use-casts';
import CastCard from '@/components/casts/cast-card';
import { Button } from '@/components/ui/button';
import { LayoutGrid, List } from 'lucide-react';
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
  const { casts, isLoading } = useCasts();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-primary">Latest Casts</h1>
        <div className="flex gap-2">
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
          {casts?.map((cast, index) => (
            <div 
              key={cast.id} 
              className={cn(
                "mb-6 break-inside-avoid",
                // Featured posts get special treatment
                index === 0 && "col-span-2 row-span-2"
              )}
            >
              <CastCard
                cast={cast}
                className={cn(
                  "h-full",
                  // Every 5th post gets special styling
                  index % 5 === 0 && "bg-primary/5 border-primary/20",
                  // First post gets hero treatment
                  index === 0 && "border-2 border-primary"
                )}
              />
            </div>
          ))}
        </Masonry>
      )}

      <style jsx global>{`
        .masonry-grid {
          display: flex;
          width: auto;
          margin-left: -1.5rem;
        }
        .masonry-grid_column {
          padding-left: 1.5rem;
          background-clip: padding-box;
        }
      `}</style>
    </div>
  );
}