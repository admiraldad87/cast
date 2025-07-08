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
export interface CommentWithAwards extends Comment {
  awards?: Award[];
  isEdited?: boolean;
  username?: string;
  parentId?: number | null;
  mentionedUsers?: string[] | null;
  // For UI organization - not sent from server
  replies?: CommentWithAwards[];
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

interface AddCommentParams {
  content: string;
  parentId?: number;
  mentionedUsers?: string[];
}

// Helper to parse @mentions from comment text
export function extractMentions(text: string): string[] {
  const mentionRegex = /@(\w+)/g;
  const matches = text.match(mentionRegex);
  
  if (!matches) return [];
  
  // Remove the @ symbol and return unique usernames
  return [...new Set(matches.map(match => match.substring(1)))];
}

// Helper to organize comments into a threaded structure
export function organizeThreadedComments(comments: CommentWithAwards[] = []): CommentWithAwards[] {
  // Create a map of all comments by ID for easy lookup
  const commentMap = new Map<number, CommentWithAwards>();
  
  // First pass: add all comments to the map
  comments.forEach(comment => {
    commentMap.set(comment.id, {...comment, replies: []});
  });
  
  // Second pass: organize into threads
  const rootComments: CommentWithAwards[] = [];
  
  commentMap.forEach(comment => {
    if (comment.parentId) {
      // This is a reply - add it to its parent's replies array
      const parent = commentMap.get(comment.parentId);
      if (parent && parent.replies) {
        parent.replies.push(comment);
      } else {
        // Parent not found, treat as root comment
        rootComments.push(comment);
      }
    } else {
      // This is a root comment
      rootComments.push(comment);
    }
  });
  
  // Sort root comments by created date (newest first)
  return rootComments.sort((a, b) => {
    const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return dateB - dateA;
  });
}

export function useComments(castId: number) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: comments, isLoading, refetch } = useQuery<CommentWithAwards[]>({
    queryKey: [`/api/casts/${castId}/comments`],
    enabled: !!castId,
    select: (data) => organizeThreadedComments(data),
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
    mutationFn: async ({ content, parentId, mentionedUsers }: AddCommentParams) => {
      // If no mentionedUsers provided, extract them from content
      const mentions = mentionedUsers || extractMentions(content);
      
      const res = await fetch(`/api/casts/${castId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content,
          parentId,
          mentionedUsers: mentions,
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
      
      // Invalidate notifications if we mentioned users
      if (data.comment.mentionedUsers && data.comment.mentionedUsers.length > 0) {
        queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      }
    },
  });

  const editComment = useMutation({
    mutationFn: async ({ commentId, content }: { commentId: number; content: string }) => {
      // Extract mentions from the edited content
      const mentionedUsers = extractMentions(content);
      
      const res = await fetch(`/api/comments/${commentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content,
          mentionedUsers
        }),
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
      
      // Invalidate notifications since we might have added new mentions
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      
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
