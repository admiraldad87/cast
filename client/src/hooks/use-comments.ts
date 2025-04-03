import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Comment } from '@db/schema';

// Define the award interface
interface Award {
  id: number;
  awardType: {
    id: number;
    name: string;
    iconUrl: string;
    description?: string;
    tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  };
  count?: number;
}

// Extend the Comment type to include awards
interface CommentWithAwards extends Comment {
  awards?: Award[];
}

interface CommentResponseData {
  comment: CommentWithAwards;
  bassCoinsEarned?: number;
  achievementUnlocked?: {
    id: string;
    name: string;
    description: string;
  } | null;
  // Privacy information
  privacyProtected: boolean;
}

// Define the available sort options for comments
export type CommentSortOption = 'newest' | 'oldest' | 'most_upvoted' | 'most_awarded';

export function useComments(castId: number, sortOption: CommentSortOption = 'newest') {
  const queryClient = useQueryClient();

  const { data: comments, isLoading, refetch } = useQuery<CommentWithAwards[]>({
    queryKey: [`/api/casts/${castId}/comments`, sortOption],
    enabled: !!castId,
    queryFn: async () => {
      const res = await fetch(`/api/casts/${castId}/comments?sort=${sortOption}`);
      if (!res.ok) throw new Error('Failed to fetch comments');
      return res.json();
    },
  });

  // Track if the user has engaged with comments for achievements
  const { data: userCommentStats } = useQuery<{
    totalComments: number;
    commentsOnThisCast: number;
  }>({
    queryKey: ['user-comment-stats', castId],
    enabled: !!castId,
    // This would normally fetch from the API, but we're mocking for the demo
    initialData: {
      totalComments: comments?.length || 0,
      commentsOnThisCast: comments?.filter(c => c.userId === -1).length || 0
    },
  });

  const addComment = useMutation({
    mutationFn: async (content: string) => {
      const res = await fetch(`/api/casts/${castId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content,
          // Add privacy preference tracking to the request
          privacyPreference: "registered-only" 
        }),
        credentials: 'include',
      });
      
      if (!res.ok) {
        throw new Error(await res.text());
      }
      
      return res.json() as Promise<CommentResponseData>;
    },
    onSuccess: (data) => {
      // Invalidate comments query to refresh the list with all sort options
      queryClient.invalidateQueries({ 
        queryKey: [`/api/casts/${castId}/comments`],
        // Match partial key to invalidate all sort options
        exact: false 
      });
      
      // If Bass Coins were earned, invalidate the user's Bass Coins balance
      if (data.bassCoinsEarned) {
        queryClient.invalidateQueries({ queryKey: ['/api/user/bass-coins'] });
      }
      
      // If an achievement was unlocked, invalidate the achievements list
      if (data.achievementUnlocked) {
        queryClient.invalidateQueries({ queryKey: ['/api/achievements'] });
      }
      
      // Invalidate user comment stats
      queryClient.invalidateQueries({ queryKey: ['user-comment-stats', castId] });
    },
  });

  return {
    comments,
    isLoading,
    addComment: addComment.mutateAsync,
    userCommentStats,
    // Expose if the mutation is currently in progress 
    isAdding: addComment.isPending,
    // Expose refetch function to manually refresh comments
    refetch
  };
}
