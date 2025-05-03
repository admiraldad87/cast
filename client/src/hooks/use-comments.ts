import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Comment } from '@db/schema';
import { useToast } from '@/hooks/use-toast';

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
  isEdited?: boolean;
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

export function useComments(castId: number) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: comments, isLoading, refetch } = useQuery<CommentWithAwards[]>({
    queryKey: [`/api/casts/${castId}/comments`],
    enabled: !!castId,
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
      // Invalidate comments query to refresh the list
      queryClient.invalidateQueries({ queryKey: [`/api/casts/${castId}/comments`] });
      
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

  const editComment = useMutation({
    mutationFn: async ({ commentId, content }: { commentId: number; content: string }) => {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
        credentials: 'include',
      });
      
      if (!res.ok) {
        throw new Error(await res.text());
      }
      
      return res.json();
    },
    onSuccess: () => {
      // Invalidate comments query to refresh the list
      queryClient.invalidateQueries({ queryKey: [`/api/casts/${castId}/comments`] });
      toast({
        title: "Comment updated",
        description: "Your comment has been successfully updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update comment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteComment = useMutation({
    mutationFn: async (commentId: number) => {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      
      if (!res.ok) {
        throw new Error(await res.text());
      }
      
      return res.json();
    },
    onSuccess: () => {
      // Invalidate comments query to refresh the list
      queryClient.invalidateQueries({ queryKey: [`/api/casts/${castId}/comments`] });
      toast({
        title: "Comment deleted",
        description: "Your comment has been successfully deleted.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete comment. Please try again.",
        variant: "destructive",
      });
    },
  });

  return {
    comments,
    isLoading,
    addComment: addComment.mutateAsync,
    editComment: editComment.mutateAsync,
    deleteComment: deleteComment.mutateAsync,
    userCommentStats,
    // Expose if the mutations are currently in progress 
    isAdding: addComment.isPending,
    isEditing: editComment.isPending,
    isDeleting: deleteComment.isPending,
    // Expose refetch function to manually refresh comments
    refetch
  };
}
