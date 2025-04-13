import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreekFavorite } from '@/../../db/schema';
import { useToast } from './use-toast';

// Define a type for the favorite users result
export type FavoriteUser = {
  userId: number;
  username: string;
  avatarUrl: string | null;
  favoriteId: number;
  createdAt: string;
};

export function useCreekFavorites(userId?: number, alwaysLiveData: boolean = false) {
  return useQuery({
    queryKey: ['/api/creek-favorites', userId, alwaysLiveData],
    queryFn: async () => {
      // Add a cache-busting timestamp to ensure we get fresh data
      const timestamp = new Date().getTime();
      // Add refresh=true parameter if we want to always get live data
      const refreshParam = alwaysLiveData ? '&refresh=true' : '';
      const response = await fetch(`/api/creek-favorites${userId ? `?userId=${userId}` : ''}&_t=${timestamp}${refreshParam}`);
      if (!response.ok) throw new Error('Failed to fetch creek favorites');
      return response.json();
    },
    enabled: !!userId, // Only run the query if we have a userId
    staleTime: alwaysLiveData ? 0 : 60 * 1000, // No stale time if we want live data
    refetchInterval: alwaysLiveData ? 30 * 1000 : 5 * 60 * 1000, // Refetch more frequently for live data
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

// Hook to get users who have favorited a creek
export function useCreekFavoriteUsers(creekId?: number) {
  return useQuery({
    queryKey: ['/api/creek-favorites/users', creekId],
    queryFn: async () => {
      const response = await fetch(`/api/creek-favorites/${creekId}/users`);
      if (!response.ok) {
        // If there's an error, return an empty result
        return { users: [], totalCount: 0 };
      }
      return response.json();
    },
    enabled: !!creekId, // Only run if creekId is provided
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
      
      // We no longer sync with pins as we've eliminated that system
      // Just log any errors from the favorites toggle itself
      if (!favoriteData) {
        console.error('Failed to toggle favorite status');
      }
      
      return favoriteData;
    },
    onSuccess: (data, variables) => {
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: ['/api/creek-favorites'] });
      queryClient.invalidateQueries({ queryKey: ['/api/creek-favorites', variables.creekId, variables.userId] });
      queryClient.invalidateQueries({ queryKey: ['/api/creek-favorites/batch'] });
      
      toast({
        title: data.added ? 'Creek favorited' : 'Creek unfavorited',
        description: data.added ? "You'll see this creek in your favorites list" : "This creek has been removed from your favorites",
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to favorite/unfavorite creek. Please try again.',
        variant: 'destructive',
      });
    },
  });
}