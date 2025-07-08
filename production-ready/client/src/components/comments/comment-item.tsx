import { useState, useRef, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { format, formatDistanceToNow } from 'date-fns';
import { ThumbsUp, ThumbsDown, Award, Loader2, Pencil, Trash2, X, Check, MessageSquareReply } from 'lucide-react';
import { useCommentVotes } from '@/hooks/use-comment-votes';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { useAwardTypes, useGiveAward } from '@/hooks/use-awards';
import { useComments, CommentWithAwards } from '@/hooks/use-comments';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useBassCoins } from '@/hooks/use-bass-coins';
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

interface CommentItemProps {
  comment: CommentWithAwards;
  onReply?: (comment: CommentWithAwards) => void;
  level?: number; // Used for indentation in threaded comments
}

export default function CommentItem({ comment, onReply, level = 0 }: CommentItemProps) {
  const [awardDialogOpen, setAwardDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(comment.content);
  const [showReplies, setShowReplies] = useState(true);
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);
  
  const {
    userVote,
    isVoteLoading,
    submitVote,
    isVoting,
    removeVote,
    isRemovingVote,
    isLoggedIn
  } = useCommentVotes(comment.id);
  
  // Use comments hook to edit/delete
  const { editComment, deleteComment } = useComments(comment.castId);
  
  // Use the award hooks
  const { data: awardTypes, isLoading: isLoadingAwardTypes } = useAwardTypes();
  const giveAward = useGiveAward();
  const isGrantingAward = giveAward.isPending;
  
  // Get actual bass coins balance
  const { data: bassCoinsData } = useBassCoins();
  const userBalance = bassCoinsData || { balance: "0" };

  const { user } = useUser();
  
  // Type assertion to handle User type
  const currentUser = user as {
    id: number;
    isAdmin?: boolean;
    username?: string;
  } | null | undefined;
  const { toast } = useToast();
  
  // Track upvotes/downvotes in local state to update UI immediately
  const [votes, setVotes] = useState({
    upvotes: comment.upvotes || 0,
    downvotes: comment.downvotes || 0,
  });

  // Check if comment is within the 90-second delete window
  const isWithin90Seconds = () => {
    if (!comment.createdAt) return false;
    
    const createdDate = new Date(comment.createdAt);
    const now = new Date();
    const diffMs = now.getTime() - createdDate.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    
    return diffSecs <= 90;
  };

  // Check if this is the user's own comment
  const isOwnComment = currentUser?.id === comment.userId;
  
  // Check if delete is allowed (own comment within 90-second window or admin)
  const canDelete = (isOwnComment && isWithin90Seconds()) || currentUser?.isAdmin;
  
  // Check if edit is allowed (own comment or admin)
  const canEdit = isOwnComment || currentUser?.isAdmin;

  // Focus the edit textarea when editing begins
  useEffect(() => {
    if (isEditing && editTextareaRef.current) {
      editTextareaRef.current.focus();
    }
  }, [isEditing]);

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

  const handleEdit = () => {
    setIsEditing(true);
    setEditedContent(comment.content);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditedContent(comment.content);
  };

  const saveEdit = async () => {
    if (!editedContent.trim()) {
      toast({
        title: "Error",
        description: "Comment cannot be empty",
        variant: "destructive"
      });
      return;
    }

    try {
      await editComment({ commentId: comment.id, content: editedContent });
      setIsEditing(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update comment",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteComment(comment.id);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete comment",
        variant: "destructive"
      });
    }
  };
  
  // Handle replying to a comment
  const handleReply = () => {
    if (onReply) {
      onReply(comment);
    }
  };
  
  // Toggle showing replies
  const toggleReplies = () => {
    setShowReplies(!showReplies);
  };

  // Calculate the vote score for display
  const voteScore = votes.upvotes - votes.downvotes;
  
  // Determine if the user has voted on this comment
  const hasUpvoted = userVote?.voteType === 'upvote';
  const hasDownvoted = userVote?.voteType === 'downvote';

  // Format the comment creation time
  const createdTimeFormatted = comment.createdAt 
    ? format(new Date(comment.createdAt), 'MMM d, yyyy')
    : 'Just now';
  
  // Format relative time for tooltip (e.g., "2 hours ago")
  const relativeTime = comment.createdAt
    ? formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })
    : 'Just now';
  
  // Check if comment has replies
  const hasReplies = comment.replies && comment.replies.length > 0;
  
  // Calculate the max level for indentation (don't go too deep)
  const maxLevel = 3;
  const indentationLevel = Math.min(level, maxLevel);
  
  // Style for indenting threaded comments
  const indentation = indentationLevel > 0 ? {
    marginLeft: `${indentationLevel * 12}px`,
    borderLeft: indentationLevel > 0 ? '1px solid var(--border)' : 'none',
    paddingLeft: indentationLevel > 0 ? '12px' : '0',
  } : {};
  
  // Process mentioned users in content for highlighting
  const highlightMentions = (content: string) => {
    if (!comment.mentionedUsers || comment.mentionedUsers.length === 0) {
      return content;
    }
    
    // Replace @username with highlighted version
    let highlightedContent = content;
    comment.mentionedUsers.forEach(username => {
      const regex = new RegExp(`@${username}\\b`, 'g');
      highlightedContent = highlightedContent.replace(regex, `<span class="text-primary font-medium">@${username}</span>`);
    });
    
    return highlightedContent;
  };

  return (
    <>
      <div className="flex gap-4 group" style={indentation}>
        <Avatar className="h-8 w-8">
          <AvatarImage src={comment.owner?.avatarUrl || undefined} />
          <AvatarFallback>
            {comment.owner?.username ? comment.owner.username[0].toUpperCase() : '?'}
          </AvatarFallback>
        </Avatar>
        
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-medium">{comment.owner?.username || `User ${comment.userId}`}</span>
              {comment.owner?.isAdmin && (
                <Badge variant="outline" className="text-xs py-0 h-5">Admin</Badge>
              )}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-sm text-muted-foreground">{createdTimeFormatted}</span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{relativeTime}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              {comment.isEdited && (
                <span className="text-xs text-muted-foreground italic">(edited)</span>
              )}
            </div>
            
            {/* Edit/Delete menu for own comments */}
            {canEdit && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <span className="sr-only">Open menu</span>
                    <svg 
                      width="15" 
                      height="15" 
                      viewBox="0 0 15 15" 
                      fill="none" 
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4 opacity-70"
                    >
                      <path 
                        d="M8.625 2.5C8.625 3.12132 8.12132 3.625 7.5 3.625C6.87868 3.625 6.375 3.12132 6.375 2.5C6.375 1.87868 6.87868 1.375 7.5 1.375C8.12132 1.375 8.625 1.87868 8.625 2.5ZM8.625 7.5C8.625 8.12132 8.12132 8.625 7.5 8.625C6.87868 8.625 6.375 8.12132 6.375 7.5C6.375 6.87868 6.87868 6.375 7.5 6.375C8.12132 6.375 8.625 6.87868 8.625 7.5ZM7.5 13.625C8.12132 13.625 8.625 13.1213 8.625 12.5C8.625 11.8787 8.12132 11.375 7.5 11.375C6.87868 11.375 6.375 11.8787 6.375 12.5C6.375 13.1213 6.87868 13.625 7.5 13.625Z" 
                        fill="currentColor" 
                        fillRule="evenodd" 
                        clipRule="evenodd"
                      />
                    </svg>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={handleEdit} disabled={isEditing}>
                    <Pencil className="mr-2 h-4 w-4" />
                    <span>Edit</span>
                  </DropdownMenuItem>
                  {canDelete && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={handleDelete} className="text-red-600">
                        <Trash2 className="mr-2 h-4 w-4" />
                        <span>Delete</span>
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
          
          {isEditing ? (
            <div className="mt-1">
              <Textarea
                ref={editTextareaRef}
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                className="min-h-[80px] text-sm"
              />
              <div className="flex justify-end gap-2 mt-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={cancelEdit}
                >
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
                <Button 
                  variant="default" 
                  size="sm" 
                  onClick={saveEdit}
                >
                  <Check className="h-4 w-4 mr-1" />
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-1 text-sm" 
              dangerouslySetInnerHTML={{ 
                __html: highlightMentions(comment.content) 
              }} 
            />
          )}
          
          {/* Display awards if the comment has any */}
          {comment.awards && comment.awards.length > 0 && (
            <div className="mt-1">
              <AwardBadge awards={comment.awards} size="sm" />
            </div>
          )}
          
          {/* Voting, Reply and Awards UI */}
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
            
            {/* Reply button - always visible when logged in */}
            {isLoggedIn && onReply && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="p-1 h-6 text-primary inline-flex items-center"
                onClick={handleReply}
              >
                <MessageSquareReply className="h-4 w-4 mr-1" />
                <span className="text-xs">Reply</span>
              </Button>
            )}
            
            {/* Award dialog - only show for non-own comments */}
            {!isOwnComment && (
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
                      {awardTypes?.map((awardType) => (
                        <Button
                          key={awardType.id}
                          variant="outline"
                          className={`flex flex-col h-auto p-4 gap-2 ${
                            parseInt(userBalance.balance) < awardType.bassCoinsPrice
                              ? "opacity-50 cursor-not-allowed"
                              : ""
                          }`}
                          disabled={
                            parseInt(userBalance.balance) < awardType.bassCoinsPrice ||
                            isGrantingAward
                          }
                          onClick={() => handleAward(awardType.id)}
                        >
                          <div className="relative">
                            <img
                              src={awardType.iconUrl}
                              alt={awardType.name}
                              className="h-12 w-12 mx-auto"
                            />
                            {awardType.tier === 'bronze' && <span className="absolute -top-1 -right-1 text-xs bg-amber-600 text-white px-1 rounded">Bronze</span>}
                            {awardType.tier === 'silver' && <span className="absolute -top-1 -right-1 text-xs bg-gray-400 text-white px-1 rounded">Silver</span>}
                            {awardType.tier === 'gold' && <span className="absolute -top-1 -right-1 text-xs bg-yellow-500 text-white px-1 rounded">Gold</span>}
                            {awardType.tier === 'platinum' && <span className="absolute -top-1 -right-1 text-xs bg-teal-500 text-white px-1 rounded">Platinum</span>}
                          </div>
                          <div className="text-center">
                            <div className="font-medium text-sm">{awardType.name}</div>
                            <div className="text-xs text-amber-600 flex items-center justify-center gap-1">
                              <Award className="h-3 w-3" />
                              {awardType.bassCoinsPrice} Bass Coins
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  )}
                  
                  <div className="border-t pt-4 flex justify-between items-center">
                    <div className="text-sm text-muted-foreground">
                      Your Balance: <span className="font-semibold text-amber-600">{userBalance.balance} Bass Coins</span>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => setAwardDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
            
            {/* Show reply count if there are replies */}
            {hasReplies && (
              <Button
                variant="ghost"
                size="sm"
                className="p-1 h-6 ml-auto"
                onClick={toggleReplies}
              >
                <span className="text-xs">
                  {showReplies 
                    ? `Hide ${comment.replies!.length} ${comment.replies!.length === 1 ? 'reply' : 'replies'}`
                    : `Show ${comment.replies!.length} ${comment.replies!.length === 1 ? 'reply' : 'replies'}`}
                </span>
              </Button>
            )}
          </div>
        </div>
      </div>
      
      {/* Render replies */}
      {hasReplies && showReplies && (
        <div className="mt-2 space-y-4">
          {comment.replies!.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              onReply={onReply}
              level={indentationLevel + 1}
            />
          ))}
        </div>
      )}
    </>
  );
}