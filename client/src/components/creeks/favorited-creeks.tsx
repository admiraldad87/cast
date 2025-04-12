import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCwIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCreekFavorites } from '@/hooks/use-creek-favorites';
import { useQueryClient } from '@tanstack/react-query';
import CreekCard from '@/components/creeks/creek-card';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';

// Define a simplified Creek type
type Creek = {
  id: number;
  name: string;
  usgsId: string;
  active: boolean;
  lastUpdated: string;
  baselineDepth?: number | null;
  baselineFlow?: number | null;
  currentDepth?: number | null;
  currentFlow?: number | null;
  county?: {
    id: number;
    countyName: string;
    stateName: string;
  } | null;
  metadata: any;
};

export default function FavoritedCreeks({ userId }: { userId: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: favorites, isLoading, refetch } = useCreekFavorites(userId);
  const [orderedFavorites, setOrderedFavorites] = useState<any[]>([]);
  
  // Initialize ordered favorites when data loads
  useEffect(() => {
    if (favorites && favorites.length > 0) {
      setOrderedFavorites([...favorites]);
    }
  }, [favorites]);
  
  // Handle drag end event - only for horizontal reordering
  const handleDragEnd = (result: DropResult) => {
    // Dropped outside the list or moved vertically
    if (!result.destination || result.source.index === result.destination.index) {
      return;
    }
    
    // Get the items from the current state
    const items = [...orderedFavorites];
    // Remove the dragged item from its position
    const [reorderedItem] = items.splice(result.source.index, 1);
    // Insert it at the new position
    items.splice(result.destination.index, 0, reorderedItem);
    
    // Update state with new order
    setOrderedFavorites(items);
  };
  
  // Helper function to get status color based on current vs baseline
  const getStatusColor = (current: number | null | undefined, baseline: number | null | undefined) => {
    if (current === null || current === undefined || baseline === null || baseline === undefined) {
      return 'bg-gray-300'; // No data
    }
    
    const percentDifference = ((current - baseline) / baseline) * 100;
    
    if (percentDifference > 30) return 'bg-red-500'; // High
    if (percentDifference < -30) return 'bg-yellow-500'; // Low
    return 'bg-green-500'; // Normal
  };

  // Helper function to extract latest measurements from metadata
  const getLatestMeasurements = (creek: Creek) => {
    const measurements = {
      depth: null as string | null,
      flow: null as string | null,
      time: null as string | null
    };
    
    if (!creek.metadata?.value?.timeSeries) return measurements;
    
    // Look for depth and flow values in the time series data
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
    
    return measurements;
  };

  // Loading state
  if (isLoading) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Favorited Creeks</h2>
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
          <h2 className="text-xl font-semibold">Favorited Creeks</h2>
          <Button 
            size="sm" 
            variant="ghost"
            onClick={() => refetch()}
          >
            <RefreshCwIcon className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        </div>
        <div className="text-center p-4">
          <p className="text-muted-foreground">
            No favorited creeks yet. Add creeks to your favorites by clicking the heart icon on any creek.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Favorited Creeks</h2>
        <Button 
          size="sm" 
          variant="ghost"
          onClick={() => refetch()}
        >
          <RefreshCwIcon className="h-4 w-4 mr-1" />
          Refresh
        </Button>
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
                  {orderedFavorites.map((favorite: any, index: number) => {
                    const creek = favorite.creek;
                    const measurements = getLatestMeasurements(creek);
                    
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