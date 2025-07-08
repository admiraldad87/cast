import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Heart, Clock, Eye, MessageCircle, Video, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Cast } from "@db/schema";
import { useCasts } from "@/hooks/use-casts";
import { useCollections } from "@/hooks/use-collections";
import { useCastAwards } from "@/hooks/use-cast-awards";
import { useCastLike, useToggleCastLike } from "@/hooks/use-cast-likes";
import { useCommentCount } from "@/hooks/use-comment-counts";
import CollectionModal from "@/components/collections/collection-modal";
import CommentDrawer from "@/components/comments/comment-drawer";
import AwardButton from "@/components/awards/award-button";
import AwardBadge from "@/components/awards/award-badge";
import { useUser } from "@/hooks/use-user";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { SiYoutube, SiTiktok } from "react-icons/si";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

interface FrontendUser {
  id: number;
  username: string;
  isAdmin?: boolean;
  role?: 'guest' | 'user' | 'admin';
}

interface CreatorCastCardProps {
  cast: Cast & {
    creator?: {
      name?: string;
      username?: string;
      avatarUrl?: string;
      creator_channel_name?: string;
      creator_channel_description?: string;
    };
  };
  showCreatorInfo?: boolean;
  className?: string;
}

export default function CreatorCastCard({ 
  cast, 
  showCreatorInfo = false, 
  className 
}: CreatorCastCardProps) {
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [isUnlikeDialogOpen, setIsUnlikeDialogOpen] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [localLikeCount, setLocalLikeCount] = useState(cast.likes || 0);
  const { isCastInCollection } = useCollections();
  const isInCollection = isCastInCollection(cast.id);
  const { user } = useUser() as { user: FrontendUser | null };
  const { commentCount } = useCommentCount(cast.id);
  const { data: awardsData, isLoading: isLoadingAwards } = useCastAwards(cast.id);
  const { toast } = useToast();
  const { data: likeStatus } = useCastLike(cast.id);
  const toggleLikeMutation = useToggleCastLike();
  
  // Track locally if user has liked the cast
  const [hasLiked, setHasLiked] = useState(false);
  
  // Update local state when like status data is loaded
  useEffect(() => {
    if (likeStatus) {
      setHasLiked(likeStatus.liked);
    }
  }, [likeStatus]);
  
  // Convert awards data to the expected format
  const awards = awardsData as Array<{
    id: number;
    awardType: {
      id: number;
      name: string;
      iconUrl: string;
      description?: string;
      tier: 'bronze' | 'silver' | 'gold' | 'platinum';
    };
    count?: number;
  }> | undefined;
  
  // Check if user is guest based on id or role
  const isGuest = !user || user.id === -1 || user.role === 'guest';
  
  // Handle liking a cast
  const handleLikeCast = async () => {
    if (isGuest) {
      window.location.href = '/login';
      return;
    }
    
    try {
      // Optimistically update UI
      const newLikeStatus = !hasLiked;
      setHasLiked(newLikeStatus);
      setLocalLikeCount(prev => newLikeStatus ? prev + 1 : Math.max(prev - 1, 0));
      
      // Call the API
      await toggleLikeMutation.mutateAsync({ castId: cast.id });
    } catch (error) {
      console.error("Error toggling cast like:", error);
      // Revert UI on error
      setHasLiked(!hasLiked);
      setLocalLikeCount(prev => hasLiked ? prev - 1 : prev + 1);
      
      toast({
        title: "Error",
        description: "Failed to toggle cast like. Please try again.",
        variant: "destructive",
      });
    }
  };

  const isYoutubeUrl =
    cast.url?.includes("youtube.com") || cast.url?.includes("youtu.be");

  // Format creation date
  const formattedDate = cast.createdAt 
    ? formatDistanceToNow(new Date(cast.createdAt), { addSuffix: true }) 
    : "";

  return (
    <>
      <Card className={`overflow-hidden transition-all ${className}`}>
        <CardHeader className="space-y-2 pb-2 px-3 pt-3">
          {/* Creator info and external link row */}
          {showCreatorInfo && cast.creator && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <a
                  href={cast.creator?.creator_channel_name ? `/creator/@${cast.creator.creator_channel_name.replace(/\s+/g, '')}` : `/creator/${cast.creatorId}`}
                  className="hover:opacity-80 transition-opacity"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={cast.creator?.avatarUrl} />
                    <AvatarFallback>
                      {cast.creator?.creator_channel_name?.[0] || "?"}
                    </AvatarFallback>
                  </Avatar>
                </a>
                <div className="flex flex-col">
                  <a
                    href={cast.creator?.creator_channel_name ? `/creator/@${cast.creator.creator_channel_name.replace(/\s+/g, '')}` : `/creator/${cast.creatorId}`}
                    className="font-medium text-sm hover:text-primary transition-colors"
                  >
                    {cast.creator?.creator_channel_name}
                  </a>
                  {cast.creator?.creator_channel_description && (
                    <span className="text-xs text-muted-foreground line-clamp-1">
                      {cast.creator.creator_channel_description}
                    </span>
                  )}
                </div>
              </div>
              {cast.url && (
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  className="px-3 py-1 h-7 bg-primary text-primary-foreground hover:bg-orange-500 hover:text-white transition-colors duration-300 shadow-sm hover:shadow"
                  onClick={() => {
                    // Track click-through
                    fetch('/api/casts/track', {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify({
                        castId: cast.id,
                        eventType: 'click-through'
                      }),
                    }).catch(err => console.error('Error tracking click-through:', err));
                  }}
                >
                  <a href={cast.url} target="_blank" rel="noopener noreferrer">
                    View Cast
                  </a>
                </Button>
              )}
            </div>
          )}

          {/* Title and description */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold leading-none text-sm">{cast.title}</h3>
              {awards && awards.length > 0 && (
                <AwardBadge awards={awards} size="sm" />
              )}
            </div>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {cast.description}
            </p>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="aspect-video relative overflow-hidden bg-muted">
            {!imageLoaded && cast.thumbnailUrl && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Skeleton className="w-full h-full" />
              </div>
            )}
            {cast.thumbnailUrl && (
              <img
                src={cast.thumbnailUrl}
                alt={cast.title}
                className={`object-cover w-full h-full transition-opacity duration-300 ${
                  imageLoaded ? "opacity-100" : "opacity-0"
                }`}
                loading="lazy"
                onLoad={() => {
                  setImageLoaded(true);
                  // Track view
                  fetch('/api/casts/track', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                      castId: cast.id,
                      eventType: 'view'
                    }),
                  }).catch(err => console.error('Error tracking view:', err));
                }}
              />
            )}
            {cast.url && (
              <div className="absolute top-2 right-2">
                <div className="p-2 rounded-full bg-black/50 backdrop-blur-sm">
                  {cast.url.includes("youtube.com") || cast.url.includes("youtu.be") ? (
                    <SiYoutube className="h-5 w-5 text-white" />
                  ) : cast.url.includes("tiktok.com") ? (
                    <SiTiktok className="h-5 w-5 text-white" />
                  ) : (
                    <Video className="h-5 w-5 text-white" />
                  )}
                </div>
              </div>
            )}
            {/* 'Add to Collection' badge if available */}
            {isInCollection && (
              <div className="absolute bottom-2 right-2">
                <Badge variant="secondary" className="bg-green-600 text-white">
                  In Collection
                </Badge>
              </div>
            )}
          </div>
        </CardContent>

        <CardFooter className="pt-2 pb-2 px-3 flex justify-between">
          <div className="flex items-center gap-2">
            {/* Comment drawer */}
            <CommentDrawer 
              castId={cast.id} 
              commentCount={commentCount} 
            />
            
            {/* Award button */}
            <AwardButton
              resourceType="cast"
              resourceId={cast.id}
              resourceOwnerId={cast.userId}
              variant="ghost"
              size="sm"
              iconOnly={true}
              className="p-1 h-6 w-6"
            />
            
            {/* Like button - Star icon for likes */}
            {isGuest ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => (window.location.href = "/login")}
                className="gap-2"
              >
                <Star className='h-4 w-4' />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLikeCast}
                className={`gap-2 ${hasLiked ? "text-yellow-500 hover:text-yellow-600" : ""}`}
              >
                <Star
                  className={`h-4 w-4 ${hasLiked ? "fill-current" : ""}`}
                />
                <span>{localLikeCount}</span>
              </Button>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            {/* Collection button (existing Heart icon) */}
            {isGuest ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => (window.location.href = "/login")}
                className="gap-2"
              >
                <Heart className='h-4 w-4' />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  isInCollection
                    ? setIsUnlikeDialogOpen(true)
                    : setIsCollectionModalOpen(true)
                }
                className={`gap-2 ${isInCollection ? "text-red-500 hover:text-red-600" : ""}`}
              >
                <Heart
                  className={`h-4 w-4 ${isInCollection ? "fill-current" : ""}`}
                />
                <span>Save</span>
              </Button>
            )}
          </div>

          <AlertDialog
            open={isUnlikeDialogOpen}
            onOpenChange={setIsUnlikeDialogOpen}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Collection Options</AlertDialogTitle>
                <AlertDialogDescription>
                  Would you like to remove this cast from your collection or add
                  it to a different one?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter className="gap-2">
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsCollectionModalOpen(true);
                    setIsUnlikeDialogOpen(false);
                  }}
                >
                  Add to Different Collection
                </Button>
                <AlertDialogAction
                  onClick={() => {
                    // TODO: Implement remove from collection
                    setIsUnlikeDialogOpen(false);
                  }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardFooter>
      </Card>

      <CollectionModal
        isOpen={isCollectionModalOpen}
        onClose={() => setIsCollectionModalOpen(false)}
        cast={cast}
      />
    </>
  );
}