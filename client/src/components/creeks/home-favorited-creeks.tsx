import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { HeartIcon, ChevronRightIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCreekFavorites } from '@/hooks/use-creek-favorites';
import { Link } from 'wouter';
import CreekCard from '@/components/creeks/creek-card';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';

type Creek = {
  id: number;
  name: string;
  usgsId: string;
  active: boolean;
  lastUpdated: string;
  baselineDepth?: number | null;
  baselineFlow?: number | null;
  metadata: any;
  county?: {
    id: number;
    countyName: string;
    stateName: string;
  } | null;
};

export default function HomeFavoritedCreeks({ userId }: { userId: number | null }) {
  const { toast } = useToast();
  // Convert null to undefined for the hook
  const userIdForHook = userId === null ? undefined : userId;
  const { data: favorites, isLoading } = useCreekFavorites(userIdForHook);
  const [topFavorites, setTopFavorites] = useState<any[]>([]);

  // Set the top 3 favorited creeks when data loads
  useEffect(() => {
    if (favorites && favorites.length > 0) {
      setTopFavorites(favorites.slice(0, 3));
    }
  }, [favorites]);

  // Handle drag end event - only for horizontal reordering
  const handleDragEnd = (result: DropResult) => {
    // Dropped outside the list or moved vertically
    if (!result.destination || result.source.index === result.destination.index) {
      return;
    }

    // Get the items from the current state
    const items = [...topFavorites];
    // Remove the dragged item from its position
    const [reorderedItem] = items.splice(result.source.index, 1);
    // Insert it at the new position
    items.splice(result.destination.index, 0, reorderedItem);

    // Update state with new order
    setTopFavorites(items);
  };

  // Loading state
  if (isLoading) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Your Favorited Creeks</h2>
        </div>
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin h-6 w-6 border-4 border-primary rounded-full border-t-transparent" />
        </div>
      </Card>
    );
  }

  // No favorited creeks state
  if (!favorites || favorites.length === 0) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Your Favorited Creeks</h2>
          <Link href="/creeks">
            <Button size="sm" variant="outline">
              Browse Creeks
            </Button>
          </Link>
        </div>
        <div className="text-center p-4">
          <p className="text-muted-foreground">
            No favorited creeks yet. Add creeks to your favorites on the Creeks page.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Your Favorited Creeks</h2>
        <Link href="/creeks">
          <Button size="sm" variant="outline">
            See All
            <ChevronRightIcon className="h-4 w-4 ml-1" />
          </Button>
        </Link>
      </div>
      
      <div className="relative">
        <div className="overflow-x-auto pb-4 hide-scrollbar">
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="creeks" direction="horizontal">
              {(provided) => (
                <div 
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className="flex gap-4" 
                  style={{ minWidth: "min-content" }}
                >
                  {topFavorites.map((favorite: any, index: number) => {
                    const creek = favorite.creek;
                    
                    // Extract measurements from creek metadata if available
                    const measurements = {
                      depth: null,
                      flow: null,
                      time: null
                    };

                    // Look for depth and flow values in the time series data if available
                    if (creek.metadata?.value?.timeSeries) {
                      creek.metadata.value.timeSeries.forEach((series: any) => {
                        const variableName = series.variable?.variableName || '';
                        const latestValue = series.values?.[0]?.value?.[0]?.value || null;
                        const timeStamp = series.values?.[0]?.value?.[0]?.dateTime || null;
                        
                        if (variableName.toLowerCase().includes('gage height') || variableName.toLowerCase().includes('depth')) {
                          measurements.depth = latestValue;
                        } else if (variableName.toLowerCase().includes('discharge') || variableName.toLowerCase().includes('flow')) {
                          measurements.flow = latestValue;
                        }
                        
                        if (timeStamp && !measurements.time) {
                          measurements.time = timeStamp;
                        }
                      });
                    }
                    
                    return (
                      <Draggable key={favorite.id} draggableId={favorite.id.toString()} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            style={{
                              ...provided.draggableProps.style,
                              opacity: snapshot.isDragging ? 0.8 : 1
                            }}
                          >
                            <CreekCard 
                              creek={creek}
                              measurements={measurements}
                              favoriteId={favorite.id}
                              isDraggable={true}
                            />
                          </div>
                        )}
                      </Draggable>
                    );
                  })}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </div>
      </div>
    </Card>
  );
}