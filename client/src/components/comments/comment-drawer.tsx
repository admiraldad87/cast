import { useState } from 'react';
import { useMediaQuery } from '@/hooks/use-media-query';
import { X, MessageCircle, Lock } from 'lucide-react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import CommentSection from './comment-section';
import { cn } from '@/lib/utils';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useCommentCount } from '@/hooks/use-comment-counts';
import type { User } from '@db/schema';

// Frontend user with additional fields
interface FrontendUser extends User {
  role?: 'guest' | 'user' | 'admin';
}

interface CommentDrawerProps {
  castId: number;
  commentCount?: number;
}

export default function CommentDrawer({ castId, commentCount: initialCommentCount = 0 }: CommentDrawerProps) {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const { user } = useUser() as { user: FrontendUser | null };
  const { toast } = useToast();
  // Use the hook to get the comment count for this cast from the global state
  const { commentCount } = useCommentCount(castId);
  
  // Check if user is guest based on id or role
  const isGuest = !user || user.id === -1 || user.role === 'guest';
  
  // For demo purposes, assume non-guest users can comment - in a real app, we'd check permissions
  const canComment = !isGuest;
  
  // Handle the responsive side based on screen size
  const side = isDesktop ? "right" : "bottom";
  
  // Set the width/height based on desktop/mobile
  const sizeClass = isDesktop 
    ? "w-[400px] max-w-md" 
    : "h-[50vh]";

  const handleOpenComments = () => {
    if (isGuest) {
      // If guest, redirect to login for privacy and achievements tracking
      toast({
        title: "Account Required",
        description: "Please log in to view and add comments. This helps us protect privacy and track your achievements.",
        variant: "default"
      });
      window.location.href = "/login";
      return;
    }
    
    setOpen(true);
  };

  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="flex items-center gap-1 px-2 hover:bg-primary/10"
              onClick={handleOpenComments}
            >
              {isGuest ? (
                <Lock className="h-4 w-4 text-muted-foreground" />
              ) : (
                <MessageCircle className="h-4 w-4" />
              )}
              <span>{commentCount}</span>
            </Button>
          </TooltipTrigger>
          {isGuest && (
            <TooltipContent>
              <p>Log in to view and post comments</p>
              <p className="text-xs text-muted-foreground">Earn Bass Coins for meaningful discussions</p>
            </TooltipContent>
          )}
        </Tooltip>
      </TooltipProvider>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent 
          side={side} 
          className={cn(
            "p-0 overflow-hidden flex flex-col", 
            sizeClass
          )}
        >
          <div className="p-4 border-b flex items-center justify-between">
            <h2 className="font-semibold">Comments ({commentCount})</h2>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 w-8 p-0"
              onClick={() => setOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex-1 overflow-auto p-4">
            <CommentSection castId={castId} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}