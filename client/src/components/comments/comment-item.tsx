import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { ThumbsUp, ThumbsDown, Award, Loader2 } from 'lucide-react';
import { useCommentVotes } from '@/hooks/use-comment-votes';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { useAwardTypes, useGiveAward } from '@/hooks/use-awards';
import AwardBadge from '@/components/awards/award-badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { Comment } from '@db/schema';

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

// Enhanced comment interface with user information
interface CommentWithUser extends Omit<Comment, 'upvotes' | 'downvotes'> {
  user?: {
    id: number;
    username: string;
    avatarUrl?: string | null;
    isAdmin?: boolean;
  };
  upvotes: number;
  downvotes: number;
  awards?: Award[];
}

interface CommentItemProps {
  comment: CommentWithUser;
}

export default function CommentItem({ comment }: CommentItemProps) {
  const [awardDialogOpen, setAwardDialogOpen] = useState(false);
  const {
    userVote,
    isVoteLoading,
    submitVote,
    isVoting,
    removeVote,
    isRemovingVote,
    isLoggedIn
  } = useCommentVotes(comment.id);
  
  // Use the award hooks
  const { data: awardTypes, isLoading: isLoadingAwardTypes } = useAwardTypes();
  const giveAward = useGiveAward();
  const isGrantingAward = giveAward.isPending;
  
  // This will be replaced with actual bass coins balance once implemented
  const userBalance = { balance: 100 }; // Placeholder for testing

  const { user } = useUser();
  
  // Type assertion to handle User type
  const currentUser = user as {
    id: number;
    isAdmin?: boolean;
  } | null | undefined;
  const { toast } = useToast();
  
  // Track upvotes/downvotes in local state to update UI immediately
  const [votes, setVotes] = useState({
    upvotes: comment.upvotes || 0,
    downvotes: comment.downvotes || 0,
  });

  const handleVote = (voteType: 'upvote' | 'downvote') => {
    if (!isLoggedIn) return;
    
    // Prevent users from voting on their own comments (except admins)
    if (currentUser?.id === comment.userId && !currentUser?.isAdmin) {
      toast({
        title: "Cannot vote on own comment",
        description: "You cannot vote on your own comments",
        variant: "destructive"
      });
      return;
    }
    
    // If user already voted the same way, remove the vote
    if (userVote && userVote.voteType === voteType) {
      // Update local state optimistically
      setVotes(prev => ({
        ...prev,
        [voteType === 'upvote' ? 'upvotes' : 'downvotes']: 
          Math.max(0, prev[voteType === 'upvote' ? 'upvotes' : 'downvotes'] - 1)
      }));
      
      removeVote();
    } 
    // If user voted the opposite way, switch the vote
    else if (userVote && userVote.voteType !== voteType) {
      // Update local state optimistically
      setVotes(prev => ({
        upvotes: voteType === 'upvote' 
          ? prev.upvotes + 1 
          : Math.max(0, prev.upvotes - 1),
        downvotes: voteType === 'downvote' 
          ? prev.downvotes + 1 
          : Math.max(0, prev.downvotes - 1)
      }));
      
      submitVote({ voteType });
    } 
    // If user hasn't voted yet, add a new vote
    else {
      // Update local state optimistically
      setVotes(prev => ({
        ...prev,
        [voteType === 'upvote' ? 'upvotes' : 'downvotes']: 
          prev[voteType === 'upvote' ? 'upvotes' : 'downvotes'] + 1
      }));
      
      submitVote({ voteType });
    }
  };

  const handleAward = (awardTypeId: number) => {
    // Prevent users from giving awards to their own comments (except admins)
    if (currentUser?.id === comment.userId && !currentUser?.isAdmin) {
      toast({
        title: "Cannot award own comment",
        description: "You cannot give awards to your own comments",
        variant: "destructive"
      });
      setAwardDialogOpen(false);
      return;
    }
    
    giveAward.mutate(
      {
        resourceId: comment.id,
        resourceType: 'comment',
        awardTypeId
      },
      {
        onSuccess: () => {
          toast({
            title: "Award Given",
            description: "You successfully gave an award to this comment"
          });
          setAwardDialogOpen(false);
        },
        onError: (error: any) => {
          toast({
            title: "Error",
            description: error.message || "Failed to give award",
            variant: "destructive"
          });
          setAwardDialogOpen(false);
        }
      }
    );
  };

  // Calculate the vote score for display
  const voteScore = votes.upvotes - votes.downvotes;
  
  // Determine if the user has voted on this comment
  const hasUpvoted = userVote?.voteType === 'upvote';
  const hasDownvoted = userVote?.voteType === 'downvote';

  return (
    <div className="flex gap-4 group">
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
        
        {/* Display awards if the comment has any */}
        {comment.awards && comment.awards.length > 0 && (
          <div className="mt-1">
            <AwardBadge awards={comment.awards} size="sm" />
          </div>
        )}
        
        {/* Voting and Awards UI */}
        <div className="flex items-center mt-2 gap-2 text-sm">
          <div className="flex items-center">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`p-1 h-6 w-6 ${hasUpvoted ? 'text-green-500' : ''}`}
                    onClick={() => handleVote('upvote')}
                    disabled={isVoteLoading || isVoting || isRemovingVote || !isLoggedIn}
                  >
                    <ThumbsUp className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{hasUpvoted ? 'Remove upvote' : 'Upvote this comment'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            
            <span className={`mx-1 ${voteScore > 0 ? 'text-green-500' : voteScore < 0 ? 'text-red-500' : ''}`}>
              {voteScore !== 0 ? voteScore : ''}
            </span>
            
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`p-1 h-6 w-6 ${hasDownvoted ? 'text-red-500' : ''}`}
                    onClick={() => handleVote('downvote')}
                    disabled={isVoteLoading || isVoting || isRemovingVote || !isLoggedIn}
                  >
                    <ThumbsDown className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{hasDownvoted ? 'Remove downvote' : 'Downvote this comment'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          
          {/* Award dialog */}
          <Dialog open={awardDialogOpen} onOpenChange={setAwardDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                variant="ghost" 
                size="sm" 
                className="p-1 h-6 text-amber-500"
                disabled={!isLoggedIn}
              >
                <Award className="h-4 w-4 mr-1" />
                <span className="text-xs">Award</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Give an Award</DialogTitle>
                <DialogDescription>
                  Show appreciation for this comment by giving an award. Awards cost Bass Coins.
                </DialogDescription>
              </DialogHeader>
              
              {isLoadingAwardTypes ? (
                <div className="flex justify-center p-4">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 py-4">
                  {awardTypes?.map((award: any) => (
                    <Button
                      key={award.id}
                      variant="outline"
                      className="flex flex-col items-center justify-center p-4 h-auto"
                      onClick={() => handleAward(award.id)}
                      disabled={
                        isGrantingAward || 
                        (userBalance && userBalance.balance < award.bassCoinsPrice)
                      }
                    >
                      <img 
                        src={award.iconUrl} 
                        alt={award.name}
                        className="w-8 h-8 mb-2" 
                      />
                      <span className="font-medium">{award.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {award.bassCoinsPrice} Bass Coins
                      </span>
                    </Button>
                  ))}
                </div>
              )}
              
              <div className="flex justify-between items-center mt-2">
                <span className="text-sm text-muted-foreground">
                  Your balance: {userBalance?.balance || 0} Bass Coins
                </span>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
}