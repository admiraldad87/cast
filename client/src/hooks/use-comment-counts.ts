import { useQuery, useQueryClient } from '@tanstack/react-query';

/**
 * Custom hook to manage comment counts for casts globally
 * This ensures all components displaying comment counts update together
 */
export function useCommentCount(castId: number) {
  const queryClient = useQueryClient();

  // Use a shared query key pattern for all comment counts
  const commentCountQueryKey = ['comment-count', castId];

  // Query to get the current comment count
  const { data: commentCount = 0, refetch } = useQuery<number>({
    queryKey: commentCountQueryKey,
    queryFn: async () => {
      const response = await fetch(`/api/casts/${castId}/comments`);
      if (!response.ok) {
        throw new Error('Failed to fetch comments');
      }
      const comments = await response.json();
      return Array.isArray(comments) ? comments.length : 0;
    },
  });

  // Function to update comment count globally
  const updateCommentCount = (newCount?: number) => {
    if (typeof newCount === 'number') {
      // Update with specific count
      queryClient.setQueryData(commentCountQueryKey, newCount);
    } else {
      // Or invalidate to trigger a refetch
      queryClient.invalidateQueries({ queryKey: commentCountQueryKey });
      // Also invalidate the comments list query to ensure everything stays in sync
      queryClient.invalidateQueries({ queryKey: [`/api/casts/${castId}/comments`] });
    }
  };

  return {
    commentCount,
    updateCommentCount,
    refetchCommentCount: refetch
  };
}