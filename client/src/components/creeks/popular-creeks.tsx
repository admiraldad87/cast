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
      <div className="p-4 space-y-4 bg-background rounded-lg">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Popular Creeks</h2>
        </div>
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin h-6 w-6 border-4 border-primary rounded-full border-t-transparent" />
        </div>
      </div>
    );
  }

  // No popular creeks state
  if (!popularCreeks || popularCreeks.length === 0) {
    return (
      <div className="p-4 space-y-4 bg-background rounded-lg">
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
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 bg-background rounded-lg">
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
                depth: null,
                flow: null,
                time: null
              };
              
              if (creek.metadata?.value?.timeSeries) {
                const gageHeightSeries = creek.metadata.value.timeSeries.find((series: any) => {
                  if (series.variable?.variableCode?.[0]?.value === '00065') return true;
                  return series.variable?.variableName?.toLowerCase().includes('gage height') || 
                         series.variable?.variableDescription?.toLowerCase().includes('gage height');
                });

                const flowSeries = creek.metadata.value.timeSeries.find((series: any) => {
                  if (series.variable?.variableCode?.[0]?.value === '00060') return true;
                  return series.variable?.variableName?.toLowerCase().includes('discharge') || 
                         series.variable?.variableName?.toLowerCase().includes('flow');
                });

                if (gageHeightSeries?.values?.[0]?.value?.[0]) {
                  measurements.depth = gageHeightSeries.values[0].value[0].value;
                  measurements.time = gageHeightSeries.values[0].value[0].dateTime;
                }

                if (flowSeries?.values?.[0]?.value?.[0]) {
                  measurements.flow = flowSeries.values[0].value[0].value;
                  if (!measurements.time) {
                    measurements.time = flowSeries.values[0].value[0].dateTime;
                  }
                }
              }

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
    </div>
  );
}