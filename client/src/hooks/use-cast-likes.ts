import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from './use-toast';

export function useCastLike(castId: number) {
  return useQuery({
    queryKey: ['/api/casts', castId, 'liked'],
    queryFn: async () => {
      const response = await fetch(`/api/casts/${castId}/liked`);
      if (!response.ok) {
        if (response.status === 401) {
          // If user is not authenticated, return not liked
          return { liked: false };
        }
        throw new Error('Failed to fetch cast like status');
      }
      return response.json();
    },
    enabled: !!castId,
  });
}

export function useToggleCastLike() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ castId }: { castId: number }) => {
      // First, check the current like status
      const statusResponse = await fetch(`/api/casts/${castId}/liked`);
      
      if (!statusResponse.ok && statusResponse.status !== 401) {
        throw new Error('Failed to check like status');
      }
      
      const status = await statusResponse.json();
      const isCurrentlyLiked = status?.liked || false;
      
      // Toggle the like status based on current state
      if (isCurrentlyLiked) {
        // Unlike the cast
        const response = await fetch(`/api/casts/${castId}/like`, {
          method: 'DELETE',
        });
        
        if (!response.ok) throw new Error('Failed to unlike the cast');
        return { liked: false, cast: await response.json() };
      } else {
        // Like the cast
        const response = await fetch(`/api/casts/${castId}/like`, {
          method: 'POST',
        });
        
        if (!response.ok) {
          // If there's an error response, try to parse it
          const errorData = await response.json().catch(() => null);
          
          if (errorData?.error === 'Already liked') {
            // If already liked, return success but tell the client the status
            return { liked: true, alreadyLiked: true };
          }
          
          throw new Error('Failed to like the cast');
        }
        
        return { liked: true, cast: await response.json() };
      }
    },
    onSuccess: (data, variables) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['/api/casts', variables.castId, 'liked'] });
      queryClient.invalidateQueries({ queryKey: ['/api/casts'] }); // Invalidate casts list which may show like counts
      
      if (!data.alreadyLiked) { // Only show toast if we successfully changed the status
        toast({
          title: data.liked ? 'Cast liked' : 'Cast unliked',
          description: data.liked 
            ? "You've liked this cast" 
            : "You've removed your like from this cast",
        });
      }
    },
    onError: (error) => {
      console.error('Error toggling cast like:', error);
      toast({
        title: 'Error',
        description: 'Failed to like/unlike cast. Please try again.',
        variant: 'destructive',
      });
    },
  });
}