import { useState } from "react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Heart, ExternalLink, Video } from "lucide-react";
import { SiYoutube, SiTiktok } from "react-icons/si";
import { Skeleton } from "@/components/ui/skeleton";
import type { Cast } from "@db/schema";
import { useCasts } from "@/hooks/use-casts";
import { useCollections } from "@/hooks/use-collections";
import CollectionModal from "@/components/collections/collection-modal";
import { Link } from "wouter";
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
import { usePermission } from "@/hooks/use-permission";
import { useUser, ExtendedUser } from "@/hooks/use-user";

interface ExtendedCast extends Omit<Cast, 'thumbnailUrl'> {
  creator?: {
    name?: string;
    username?: string;
    avatarUrl?: string;
    creator_channel_name?: string;
    creator_channel_description?: string;
  };
  // Make thumbnailUrl accept null values to match DB schema
  thumbnailUrl: string | null;
}

interface CastCardProps {
  cast: ExtendedCast;
  className?: string;
}

export default function CastCard({ cast, className }: CastCardProps) {
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const [isUnlikeDialogOpen, setIsUnlikeDialogOpen] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const { likeCast } = useCasts();
  const { isCastInCollection, removeFromCollection, collections } = useCollections();
  const isInCollection = isCastInCollection(cast.id);
  const canCollectCasts = usePermission("collectCasts");
  const { user } = useUser();
  const [isRemoving, setIsRemoving] = useState(false);
  
  // Safe check for user role
  const isGuest = (user as ExtendedUser)?.role === 'guest' || !user;

  const isYoutubeUrl =
    cast.url?.includes("youtube.com") || cast.url?.includes("youtu.be");

  return (
    <>
      <Card className={`overflow-hidden transition-all ${className}`}>
        <CardHeader className="space-y-2 pb-2 px-3 pt-3">
          {/* Creator info and external link row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <a
                href={cast.creator ? `/creator/${cast.creatorId}` : "#"}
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
                  href={cast.creator ? `/creator/${cast.creatorId}` : "#"}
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
              >
                <a href={cast.url} target="_blank" rel="noopener noreferrer">
                  View Cast
                </a>
              </Button>
            )}
          </div>

          {/* Title and description */}
          <div className="space-y-1">
            <h3 className="font-semibold leading-none text-sm">{cast.title}</h3>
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
                onLoad={() => setImageLoaded(true)}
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
          </div>
        </CardContent>

        <CardFooter className="pt-2 pb-2 px-3">
          {isGuest ? (
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="ml-auto gap-2"
            >
              <Link to="/login">
                <Heart className='h-4 w-4' />
              </Link>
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
              className={`ml-auto gap-2 ${isInCollection ? "text-red-500 hover:text-red-600" : ""}`}
            >
              <Heart
                className={`h-4 w-4 ${isInCollection ? "fill-current" : ""}`}
              />
              <span>
                {isInCollection ? (cast.likes || 0) + 1 : cast.likes || 0}
              </span>
            </Button>
          )}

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
                  onClick={async () => {
                    setIsRemoving(true);
                    try {
                      // Get the collection ID that contains this cast
                      const collectionsWithCast = collections?.filter(collection => 
                        collection.items?.some(item => item.castId === cast.id)
                      );
                      
                      if (collectionsWithCast && collectionsWithCast.length > 0) {
                        // Remove from the first collection that contains the cast
                        await removeFromCollection({
                          collectionId: collectionsWithCast[0].id,
                          castId: cast.id,
                        });
                      }
                    } catch (error) {
                      console.error("Failed to remove from collection:", error);
                    } finally {
                      setIsRemoving(false);
                      setIsUnlikeDialogOpen(false);
                    }
                  }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={isRemoving}
                >
                  {isRemoving ? "Removing..." : "Remove"}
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