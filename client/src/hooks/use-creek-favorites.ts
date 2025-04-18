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

export function useCreekFavorites(userId?: number) {
  return useQuery({
    queryKey: ['/api/creek-favorites', userId],
    queryFn: async () => {
      const timestamp = new Date().getTime();
      // Always use refresh=true and force fresh data with cache-busting timestamp
      const response = await fetch(`/api/creek-favorites${userId ? `?userId=${userId}` : ''}&_t=${timestamp}&refresh=true&forceFresh=true`, {
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      });
      if (!response.ok) throw new Error('Failed to fetch creek favorites');
      return response.json();
    },
    enabled: !!userId,
    staleTime: 0, // Never consider data as fresh
    refetchInterval: 10 * 1000, // Refetch every 10 seconds (reduced from 15)
    refetchOnWindowFocus: true, // Refetch when window regains focus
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