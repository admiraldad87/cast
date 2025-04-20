
import { Card } from '@/components/ui/card';
import { useTrendingCreeks } from '@/hooks/use-trending-creeks';
import CreekCard from '@/components/creeks/creek-card';
import { Skeleton } from '@/components/ui/skeleton';

export default function TrendingLocationsPage() {
  const { data: trendingCreeks, isLoading } = useTrendingCreeks();

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="border-b pb-8">
          <h1 className="text-4xl font-bold">Trending Locations</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Most popular creek locations right now
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-[200px] w-full" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b pb-8">
        <h1 className="text-4xl font-bold">Trending Locations</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Most popular creek locations right now
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {trendingCreeks?.map((creek) => (
          <CreekCard
            key={creek.id}
            creek={creek}
            measurements={{
              depth: creek.currentDepth?.toString() || null,
              flow: creek.currentFlow?.toString() || null,
              time: creek.lastUpdated
            }}
          />
        ))}
      </div>
    </div>
  );
}
