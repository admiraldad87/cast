import { useState } from "react";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Heart, ExternalLink, Clock, Eye, MessageCircle, Video } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Cast } from "@db/schema";
import { useCasts } from "@/hooks/use-casts";
import { useCollections } from "@/hooks/use-collections";
import CollectionModal from "@/components/collections/collection-modal";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { SiYoutube, SiTiktok } from "react-icons/si";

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
  const [imageLoaded, setImageLoaded] = useState(false);
  const { likeCast } = useCasts();
  const { isCastInCollection } = useCollections();
  const isInCollection = isCastInCollection(cast.id);

  const isYoutubeUrl =
    cast.url?.includes("youtube.com") || cast.url?.includes("youtu.be");

  // Format creation date
  const formattedDate = cast.createdAt 
    ? formatDistanceToNow(new Date(cast.createdAt), { addSuffix: true }) 
    : "";

  return (
    <>
      <Card className={`overflow-hidden transition-all hover:shadow-md ${className}`}>
        {/* Thumbnail area */}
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
          {/* 'Add to Collection' badge if available */}
          {isInCollection && (
            <div className="absolute bottom-2 right-2">
              <Badge variant="secondary" className="bg-green-600 text-white">
                In Collection
              </Badge>
            </div>
          )}
        </div>

        <CardContent className="p-4">
          {/* Creator info - only show if requested */}
          {showCreatorInfo && cast.creator && (
            <div className="flex items-center gap-2 mb-3">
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
              <a
                href={cast.creator?.creator_channel_name ? `/creator/@${cast.creator.creator_channel_name.replace(/\s+/g, '')}` : `/creator/${cast.creatorId}`}
                className="font-medium text-sm hover:text-primary transition-colors"
              >
                {cast.creator?.creator_channel_name}
              </a>
            </div>
          )}

          {/* Title and description */}
          <div className="space-y-1">
            <h3 className="font-semibold leading-tight line-clamp-1">{cast.title}</h3>
            {cast.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 h-10">
                {cast.description}
              </p>
            )}
          </div>

          {/* Stats and actions */}
          <div className="flex items-center justify-between mt-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-3">
              {/* Likes count */}
              <div className="flex items-center">
                <Heart className="h-4 w-4 mr-1" /> 
                <span>{cast.likes || 0}</span>
              </div>

              {/* Date */}
              <div className="flex items-center">
                <Clock className="h-4 w-4 mr-1" /> 
                <span>{formattedDate}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="p-1 h-7"
                onClick={() => setIsCollectionModalOpen(true)}
              >
                <MessageCircle className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                className="p-1 h-7"
                asChild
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
                  <Eye className="h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Collection modal */}
      <CollectionModal
        isOpen={isCollectionModalOpen}
        onClose={() => setIsCollectionModalOpen(false)}
        cast={cast}
      />
    </>
  );
}