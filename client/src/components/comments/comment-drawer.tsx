import { useState, useEffect } from 'react';
import { useMediaQuery } from '@/hooks/use-media-query';
import { X, MessageCircle } from 'lucide-react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import CommentSection from './comment-section';
import { cn } from '@/lib/utils';

interface CommentDrawerProps {
  castId: number;
  commentCount?: number;
}

export default function CommentDrawer({ castId, commentCount = 0 }: CommentDrawerProps) {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  
  // Handle the responsive side based on screen size
  const side = isDesktop ? "right" : "bottom";
  
  // Set the width/height based on desktop/mobile
  const sizeClass = isDesktop 
    ? "w-[400px] max-w-md" 
    : "h-[50vh]";

  return (
    <>
      <Button 
        variant="ghost" 
        size="sm" 
        className="flex items-center gap-1 px-2 hover:bg-primary/10"
        onClick={() => setOpen(true)}
      >
        <MessageCircle className="h-4 w-4" />
        <span>{commentCount}</span>
      </Button>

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