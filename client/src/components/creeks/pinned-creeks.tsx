import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PinIcon, ArrowUpCircleIcon, ArrowDownCircleIcon, ExternalLinkIcon, RefreshCwIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';
import { usePinnedCreeks, useUpdatePinnedCreeks } from '@/hooks/use-pinned-creeks';
import { useQueryClient } from '@tanstack/react-query';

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

type PinnedCreek = {
  id: number;
  creekId: number;
  userId: number;
  order: number;
  creek: Creek;
};

export default function PinnedCreeks({ userId }: { userId: number }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: pinnedCreeks, isLoading, refetch } = usePinnedCreeks(userId);
  const updatePinnedCreeksMutation = useUpdatePinnedCreeks();
  
  // Local state to track the pinned creeks order
  const [pinnedCreeksState, setPinnedCreeksState] = useState<PinnedCreek[]>([]);

  // Initialize the state when data is loaded
  useEffect(() => {
    if (pinnedCreeks) {
      // Sort by the order field
      const sortedCreeks = [...pinnedCreeks].sort((a, b) => a.order - b.order);
      setPinnedCreeksState(sortedCreeks);
    }
  }, [pinnedCreeks]);

  // Handler for drag and drop
  const onDragEnd = (result: DropResult) => {
    // Dropped outside the list
    if (!result.destination) {
      return;
    }

    // Reorder the creeks
    const reordered = Array.from(pinnedCreeksState);
    const [removed] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, removed);

    // Update the order field on each item
    const updatedCreeks = reordered.map((creek, index) => ({
      ...creek,
      order: index
    }));
    
    // Update local state
    setPinnedCreeksState(updatedCreeks);
    
    // Update in the database
    updatePinnedCreeksMutation.mutate({
      userId,
      creeks: updatedCreeks.map((creek) => ({
        id: creek.id,
        order: creek.order
      }))
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({queryKey: ['/api/creek-pins']});
        toast({
          title: 'Creek order updated',
          description: 'Your pinned creeks have been reordered.',
          variant: 'default'
        });
      },
      onError: (error: unknown) => {
        toast({
          title: 'Failed to update creek order',
          description: 'Please try again or refresh the page.',
          variant: 'destructive'
        });
        console.error('Failed to update creek order:', error);
        refetch(); // Revert to server state on error
      }
    });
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
          <h2 className="text-xl font-semibold">Pinned Creeks</h2>
        </div>
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin h-6 w-6 border-4 border-primary rounded-full border-t-transparent" />
        </div>
      </Card>
    );
  }

  // No pinned creeks state
  if (!pinnedCreeksState.length) {
    return (
      <Card className="p-4 space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Pinned Creeks</h2>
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
            No pinned creeks yet. Pin your favorite creeks for quick access by tapping the pin icon on any creek.
          </p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Pinned Creeks</h2>
        <Button 
          size="sm" 
          variant="ghost"
          onClick={() => refetch()}
        >
          <RefreshCwIcon className="h-4 w-4 mr-1" />
          Refresh
        </Button>
      </div>
      
      <div className="text-xs text-muted-foreground italic">
        Drag to reorder your pinned creeks
      </div>
      
      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="pinned-creeks">
          {(provided) => (
            <div
              {...provided.droppableProps}
              ref={provided.innerRef}
              className="space-y-2"
            >
              {pinnedCreeksState.map((pinnedCreek, index) => {
                const creek = pinnedCreek.creek;
                const measurements = getLatestMeasurements(creek);
                
                // Get status colors
                const depthStatus = getStatusColor(
                  creek.currentDepth || (measurements.depth ? parseFloat(measurements.depth) : null), 
                  creek.baselineDepth
                );
                
                const flowStatus = getStatusColor(
                  creek.currentFlow || (measurements.flow ? parseFloat(measurements.flow) : null), 
                  creek.baselineFlow
                );
                
                return (
                  <Draggable key={pinnedCreek.id} draggableId={pinnedCreek.id.toString()} index={index}>
                    {(provided) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        className="bg-card border rounded-lg p-3 shadow-sm hover:shadow-md transition-shadow duration-200"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-grow">
                            <h3 className="font-semibold truncate">{creek.name}</h3>
                            <div className="text-xs text-muted-foreground">
                              {creek.county ? `${creek.county.countyName}, ${creek.county.stateName}` : 'Unknown location'}
                            </div>
                          </div>
                          
                          <Badge variant={creek.active ? "default" : "secondary"} className="ml-2">
                            {creek.active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <div className="flex items-center space-x-1">
                            <div className={`w-2 h-2 rounded-full ${depthStatus}`}></div>
                            <span className="text-xs font-medium">Depth:</span>
                            <span className="text-xs">{measurements.depth || 'N/A'}</span>
                          </div>
                          
                          <div className="flex items-center space-x-1">
                            <div className={`w-2 h-2 rounded-full ${flowStatus}`}></div>
                            <span className="text-xs font-medium">Flow:</span>
                            <span className="text-xs">{measurements.flow || 'N/A'}</span>
                          </div>
                        </div>
                        
                        <div className="flex justify-between items-center mt-2 pt-2 border-t">
                          <span className="text-xs text-muted-foreground">
                            {measurements.time ? new Date(measurements.time).toLocaleString() : 'No timestamp'}
                          </span>
                          
                          <Button
                            variant="ghost" 
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => window.open(`https://waterdata.usgs.gov/monitoring-location/${creek.usgsId}`, '_blank')}
                          >
                            <ExternalLinkIcon className="h-3 w-3" />
                          </Button>
                        </div>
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
    </Card>
  );
}