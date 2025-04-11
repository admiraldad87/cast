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

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ creekId, userId }: { creekId: number; userId: number }) => {
      const response = await fetch('/api/creek-favorites/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creekId, userId }),
      });
      if (!response.ok) throw new Error('Failed to toggle favorite');
      return response.json();
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/creek-favorites'] });
      queryClient.invalidateQueries({ queryKey: ['/api/creek-favorites', variables.creekId, variables.userId] });
      toast({
        title: data.added ? 'Creek added to favorites' : 'Creek removed from favorites',
        description: data.added ? "You'll see this creek in your favorites list" : "This creek has been removed from your favorites",
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update favorite status. Please try again.',
        variant: 'destructive',
      });
    },
  });
}