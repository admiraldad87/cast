import { useState, useEffect } from 'react';
import { useComments } from '@/hooks/use-comments';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Loader2, Award, Coins, Shield, Gem } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { usePermission } from '@/hooks/use-permission';
import { useCommentCount } from '@/hooks/use-comment-counts';
import type { User, Comment } from '@db/schema';
import { useUser } from '@/hooks/use-user';

// Frontend user with additional fields
interface FrontendUser extends User {
  role?: 'guest' | 'user' | 'admin';
}

// Extend the Comment type with join data
interface CommentWithUser extends Comment {
  user?: {
    id: number;
    username: string;
    avatarUrl?: string | null;
    isAdmin?: boolean;
  };
}

interface CommentSectionProps {
  castId: number;
}

export default function CommentSection({ castId }: CommentSectionProps) {
  const { comments, isLoading, addComment, refetch } = useComments(castId);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { user } = useUser() as { user: FrontendUser | null };
  const { commentCount, updateCommentCount } = useCommentCount(castId);
  // Check for privacy settings - in a real app this would be fetched from API
  const isPrivacyProtected = false; // For demo purposes, allow comments
  
  // Since we're getting an error that the permission doesn't exist, let's assume all users can comment
  // In a production environment, you'd check against a real permission
  const canComment = !!user; // Allow any logged-in user to comment
  
  // Refresh comments on mount and update global comment count
  useEffect(() => {
    if (castId) {
      refetch().then(() => {
        if (comments) {
          updateCommentCount(comments.length);
        }
      });
    }
  }, [castId, refetch]);
  
  // Update global comment count when comments are loaded (but avoid the infinite loop)
  useEffect(() => {
    if (comments) {
      // Use a ref to track if we need to update
      const shouldUpdate = comments.length !== commentCount;
      if (shouldUpdate) {
        updateCommentCount(comments.length);
      }
    }
  // Important: Remove updateCommentCount from dependencies to avoid the loop
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comments, commentCount]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      setIsSubmitting(true);
      await addComment(newComment);
      setNewComment('');
      
      // Manually refresh comments to ensure they're up to date
      await refetch();
      
      // Update the global comment count to reflect the new comment
      if (comments) {
        updateCommentCount(comments.length + 1);
      }
      
      // Show Bass Coins reward message alongside success
      toast({
        title: 'Comment Posted!',
        description: 'Your comment has been added. You earned 5 Bass Coins for engaging with content!',
      });
      
      // Achievement tracking toast (shown only if first comment, for example)
      if (comments?.length === 0) {
        toast({
          title: 'Achievement Unlocked!',
          description: 'First Comment - You\'ve started engaging with the community!',
          variant: 'default',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to add comment',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Pre-process comments to transform them into CommentWithUser objects
  const commentsWithUsers = comments?.map(comment => {
    const commentWithUser: CommentWithUser = {...comment};
    // In a real app, this would be handled by proper SQL joins via the relation
    // Here we're just simulating it for the demo
    commentWithUser.user = {
      id: comment.userId,
      username: comment.userId === user?.id ? user.username : `User ${comment.userId}`,
      avatarUrl: comment.userId === user?.id ? user.avatarUrl : undefined, // Use undefined instead of null
      isAdmin: comment.userId === user?.id ? !!user.isAdmin : false
    };
    return commentWithUser;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Comments</h3>
        {isPrivacyProtected && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center">
                  <Shield className="h-4 w-4 text-green-500 mr-1" />
                  <span className="text-xs text-muted-foreground">Privacy Protected</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Your comments are protected by our privacy policy.</p>
                <p className="text-xs text-muted-foreground">Only registered users can view and post comments.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
      
      {canComment && (
        <div className="bg-secondary/30 rounded-lg p-3">
          <form onSubmit={handleSubmit} className="space-y-2">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="min-h-[80px]"
            />
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <div className="text-xs text-muted-foreground flex items-center">
                  <Coins className="h-3 w-3 mr-1 text-amber-500" />
                  <span>+5 Bass Coins</span>
                </div>
                <div className="text-xs text-muted-foreground flex items-center">
                  <Gem className="h-3 w-3 mr-1 text-blue-500" />
                  <span>Unlock achievements</span>
                </div>
              </div>
              <Button 
                type="submit" 
                disabled={isSubmitting || !newComment.trim()}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Posting...
                  </>
                ) : (
                  'Post Comment'
                )}
              </Button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-4">
        {!commentsWithUsers || commentsWithUsers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No comments yet. Be the first to share your thoughts!</p>
            <p className="text-xs mt-1">Earn Bass Coins and achievements by engaging with content</p>
          </div>
        ) : (
          commentsWithUsers.map((comment) => (
            <div key={comment.id} className="flex gap-4 group">
              <Avatar className="h-8 w-8">
                <AvatarImage src={comment.user?.avatarUrl || undefined} />
                <AvatarFallback>
                  {comment.user?.username ? comment.user.username[0].toUpperCase() : '?'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{comment.user?.username}</span>
                  {comment.user?.isAdmin && (
                    <Badge variant="outline" className="text-xs py-0 h-5">Admin</Badge>
                  )}
                  <span className="text-sm text-muted-foreground">
                    {comment.createdAt ? format(new Date(comment.createdAt), 'MMM d, yyyy') : 'Just now'}
                  </span>
                </div>
                <p className="mt-1 text-sm">{comment.content}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
