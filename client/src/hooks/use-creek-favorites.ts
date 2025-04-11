import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreekFavorite } from '@/../../db/schema';
import { useToast } from './use-toast';

export function useCreekFavorites(userId?: number) {
  return useQuery({
    queryKey: ['/api/creek-favorites', userId],
    queryFn: async () => {
      const response = await fetch(`/api/creek-favorites${userId ? `?userId=${userId}` : ''}`);
      if (!response.ok) throw new Error('Failed to fetch creek favorites');
      return response.json();
    },
    enabled: !!userId, // Only run the query if we have a userId
  });
}

export function useCreekFavorite(creekId: number, userId?: number) {
  return useQuery({
    queryKey: ['/api/creek-favorites', creekId, userId],
    queryFn: async () => {
      const response = await fetch(`/api/creek-favorites/${creekId}${userId ? `?userId=${userId}` : ''}`);
      if (!response.ok) {
        if (response.status === 404) {
          return { isFavorite: false };
        }
        throw new Error('Failed to fetch creek favorite status');
      }
      return response.json();
    },
    enabled: !!creekId && !!userId, // Only run if we have both creekId and userId
  });
}

// New batch API hook for getting multiple creek favorite statuses at once
export function useBatchCreekFavorites(creekIds: number[], userId?: number) {
  return useQuery({
    queryKey: ['/api/creek-favorites/batch', creekIds, userId],
    queryFn: async () => {
      const response = await fetch('/api/creek-favorites/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creekIds, userId }),
      });
      
      if (!response.ok) {
        if (response.status === 404) {
          // Create a default response with all creeks marked as not favorites
          return creekIds.reduce((acc, creekId) => {
            acc[creekId] = { creekId, isFavorite: false, favoriteId: null };
            return acc;
          }, {} as Record<number, { creekId: number, isFavorite: boolean, favoriteId: number | null }>);
        }
        throw new Error('Failed to fetch batch creek favorite statuses');
      }
      
      return response.json();
    },
    enabled: creekIds.length > 0 && !!userId,
  });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ creekId, userId }: { creekId: number; userId: number }) => {
      // 1. Toggle the favorite status first
      const favoriteResponse = await fetch('/api/creek-favorites/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creekId, userId }),
      });
      
      if (!favoriteResponse.ok) throw new Error('Failed to toggle favorite');
      const favoriteData = await favoriteResponse.json();
      
      // 2. Now sync with pin status - if added as favorite, add as pin; if removed as favorite, remove as pin
      try {
        if (favoriteData.added) {
          // Add to pins
          await fetch('/api/creek-pins', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ creekId, userId }),
          });
        } else if (favoriteData.favorite) {
          // If we have the favorite ID, we can try to find and remove any corresponding pin
          // First find any existing pins for this creek
          const pinsResponse = await fetch(`/api/creek-pins?userId=${userId}`);
          if (pinsResponse.ok) {
            const pins = await pinsResponse.json();
            const matchingPin = pins.find((pin: any) => pin.creekId === creekId);
            
            if (matchingPin) {
              // Remove the pin
              await fetch(`/api/creek-pins/${matchingPin.id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
              });
            }
          }
        }
      } catch (error) {
        console.error('Error syncing favorite with pin:', error);
        // Continue anyway, as the favorite toggle was successful
      }
      
      return favoriteData;
    },
    onSuccess: (data, variables) => {
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: ['/api/creek-favorites'] });
      queryClient.invalidateQueries({ queryKey: ['/api/creek-favorites', variables.creekId, variables.userId] });
      queryClient.invalidateQueries({ queryKey: ['/api/creek-favorites/batch'] });
      
      // Also invalidate pin queries
      queryClient.invalidateQueries({ queryKey: ['/api/creek-pins'] });
      
      toast({
        title: data.added ? 'Creek pinned' : 'Creek unpinned',
        description: data.added ? "You'll see this creek in your pinned list" : "This creek has been removed from your pins",
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to pin/unpin creek. Please try again.',
        variant: 'destructive',
      });
    },
  });
}