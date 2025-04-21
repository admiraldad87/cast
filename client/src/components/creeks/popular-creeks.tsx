import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronRightIcon } from 'lucide-react';
import { Link } from 'wouter';
import CreekCard from '@/components/creeks/creek-card';
import { usePopularCreeks } from '@/hooks/use-popular-creeks';

export default function PopularCreeks() {
  const { data: popularCreeks, isLoading } = usePopularCreeks(5);

  // Loading state
  if (isLoading) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Popular Creeks</h2>
        </div>
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin h-6 w-6 border-4 border-primary rounded-full border-t-transparent" />
        </div>
      </Card>
    );
  }

  // No popular creeks state
  if (!popularCreeks || popularCreeks.length === 0) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Popular Creeks</h2>
          <Link href="/creeks">
            <Button size="sm" variant="outline">
              Browse Creeks
            </Button>
          </Link>
        </div>
        <div className="text-center p-4">
          <p className="text-muted-foreground">
            No popular creeks found. Be the first to favorite a creek!
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Popular Creeks</h2>
        <Link href="/creeks">
          <Button size="sm" variant="outline">
            See All
            <ChevronRightIcon className="h-4 w-4 ml-1" />
          </Button>
        </Link>
      </div>

      <div className="relative">
        <div className="overflow-x-auto pb-4 hide-scrollbar scroll-smooth px-2">
          <div className="flex gap-4 px-3" style={{ minWidth: "min-content" }}>
            {popularCreeks.map((item) => {
              const creek = item.creek;
              const measurements = {
                depth: creek.currentDepth !== null ? creek.currentDepth?.toString() : null,
                flow: creek.currentFlow !== null ? creek.currentFlow?.toString() : null,
                time: creek.lastUpdated || null
              };

              return (
                <CreekCard 
                  key={creek.id}
                  creek={creek}
                  measurements={measurements}
                  className="w-[280px] flex-none"
                />
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}