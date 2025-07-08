import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { apiRequest } from '@/lib/queryClient';

/**
 * Hook for handling comment voting functionality
 */
export function useCommentVotes(commentId: number) {
  const queryClient = useQueryClient();
  const { user, isLoggedIn } = useUser();
  
  // Fetch existing vote for the comment (if user is logged in)
  const { data: userVote, isLoading: isVoteLoading } = useQuery({
    queryKey: ['/api/comments/votes', commentId, isLoggedIn ? (user?.id || -1) : -1],
    queryFn: async () => {
      if (!isLoggedIn) return null;
      const response = await apiRequest(`/api/comments/${commentId}/vote`);
      return response.ok ? await response.json() : null;
    },
    enabled: !!user && isLoggedIn
  });

  // Vote mutation
  const { mutate: submitVote, isPending: isVoting } = useMutation({
    mutationFn: async ({ voteType }: { voteType: 'upvote' | 'downvote' }) => {
      if (!isLoggedIn) {
        toast({
          title: "Login Required",
          description: "You need to login to vote on comments",
          variant: "destructive"
        });
        return;
      }
      
      const response = await apiRequest(`/api/comments/${commentId}/vote`, {
        method: 'POST',
        data: { voteType }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to submit vote');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['/api/comments', commentId] });
      queryClient.invalidateQueries({ queryKey: ['/api/comments/votes', commentId] });
      toast({
        title: "Vote Recorded",
        description: "Your vote has been recorded",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to submit vote",
        variant: "destructive"
      });
    }
  });
  
  // Remove vote mutation
  const { mutate: removeVote, isPending: isRemovingVote } = useMutation({
    mutationFn: async () => {
      if (!isLoggedIn || !userVote) return;
      
      const response = await apiRequest(`/api/comments/${commentId}/vote`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to remove vote');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['/api/comments', commentId] });
      queryClient.invalidateQueries({ queryKey: ['/api/comments/votes', commentId] });
      toast({
        title: "Vote Removed",
        description: "Your vote has been removed",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to remove vote",
        variant: "destructive"
      });
    }
  });
  
  return {
    userVote,
    isVoteLoading,
    submitVote,
    isVoting,
    removeVote,
    isRemovingVote,
    isLoggedIn
  };
}