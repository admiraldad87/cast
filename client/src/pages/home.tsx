import { useCasts } from '@/hooks/use-casts';
import CastCard from '@/components/casts/cast-card';
import { Button } from '@/components/ui/button';
import { LayoutGrid, List } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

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
        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {casts?.map((cast, index) => (
            <CastCard
              key={cast.id}
              cast={cast}
              className={cn(
                // Featured posts (first and every 6th post)
                index === 0 || (index + 1) % 6 === 0 ? "md:col-span-2 lg:col-span-3" : "",
                // Medium posts (every 4th post)
                (index + 1) % 4 === 0 ? "md:col-span-2 lg:col-span-2" : ""
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}