import { useParams } from 'wouter';
import { useCast } from '@/hooks/use-cast';
import { useComments } from '@/hooks/use-comments';
import { Loader2, ExternalLink, Calendar, Eye, Heart, MessageCircle } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import CommentSection from '@/components/comments/comment-section';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import AwardButton from '@/components/awards/award-button';
import AwardBadge from '@/components/awards/award-badge';
import { SiYoutube, SiTiktok } from 'react-icons/si';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useUser } from '@/hooks/use-user';
import { usePermission } from '@/hooks/use-permission';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function CastDetailPage() {
  const { id } = useParams();
  const { data: cast, isLoading, error } = useCast(id);
  const [imageLoaded, setImageLoaded] = useState(false);
  const { user } = useUser();
  const canCollectCasts = usePermission('collectCasts');
  
  const isYoutubeUrl = cast?.url?.includes('youtube.com') || cast?.url?.includes('youtu.be');
  const isTiktokUrl = cast?.url?.includes('tiktok.com');
  
  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-4 flex justify-center items-center min-h-[50vh]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }
  
  if (error || !cast) {
    return (
      <div className="max-w-4xl mx-auto p-4 space-y-4">
        <h1 className="text-2xl font-bold">Cast Not Found</h1>
        <p>The cast you're looking for doesn't exist or has been removed.</p>
        <Button asChild>
          <a href="/">Back to Home</a>
        </Button>
      </div>
    );
  }
  
  // Track view
  if (cast.id) {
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
  }
  
  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <h1 className="text-2xl md:text-3xl font-bold">{cast.title}</h1>
          
          <div className="flex items-center gap-3">
            {/* Award button for cast */}
            <AwardButton 
              resourceType="cast"
              resourceId={cast.id}
              resourceOwnerId={cast.userId}
              variant="outline"
              size="sm"
            />
            
            {/* View on platform button */}
            {cast.url && (
              <Button 
                variant="outline" 
                size="sm"
                className="gap-1.5"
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
                <a href={cast.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5">
                  {isYoutubeUrl ? (
                    <SiYoutube className="h-4 w-4 text-red-600" />
                  ) : isTiktokUrl ? (
                    <SiTiktok className="h-4 w-4" />
                  ) : (
                    <ExternalLink className="h-4 w-4" />
                  )}
                  Watch Original
                </a>
              </Button>
            )}
          </div>
        </div>
        
        {/* Creator info */}
        {cast.creator && (
          <div className="flex items-center gap-2">
            <a
              href={`/creator/${cast.creator.id}`}
              className="hover:opacity-80 transition-opacity flex items-center gap-2"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={cast.creator.avatarUrl || undefined} />
                <AvatarFallback>
                  {cast.creator.creator_channel_name?.[0] || "?"}
                </AvatarFallback>
              </Avatar>
              <span className="font-medium">
                {cast.creator.creator_channel_name}
              </span>
            </a>
            
            {cast.creator.verified && (
              <Badge variant="outline" className="text-xs py-0 h-5 bg-blue-100 hover:bg-blue-100">
                Verified
              </Badge>
            )}
          </div>
        )}
        
        {/* Cast thumbnail */}
        <div className="aspect-video relative overflow-hidden bg-muted rounded-md">
          {!imageLoaded && cast.thumbnailUrl && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Skeleton className="w-full h-full" />
            </div>
          )}
          {cast.thumbnailUrl ? (
            <img
              src={cast.thumbnailUrl}
              alt={cast.title}
              className={`object-cover w-full h-full transition-opacity duration-300 ${
                imageLoaded ? "opacity-100" : "opacity-0"
              }`}
              loading="lazy"
              onLoad={() => setImageLoaded(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-muted">
              <ExternalLink className="h-12 w-12 text-muted-foreground" />
            </div>
          )}
        </div>
        
        {/* Cast stats */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4" />
            <span>{cast.createdAt ? format(new Date(cast.createdAt), 'MMM d, yyyy') : 'Unknown date'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Eye className="h-4 w-4" />
            <span>{cast.views?.toLocaleString() || 0} views</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Heart className="h-4 w-4" />
            <span>{cast.likes?.toLocaleString() || 0} likes</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MessageCircle className="h-4 w-4" />
            <span>{cast.commentCount?.toLocaleString() || 0} comments</span>
          </div>
          
          {cast.category && (
            <Badge variant="outline" className="ml-auto">
              {cast.category.name}
            </Badge>
          )}
        </div>
        
        {/* Awards display */}
        {cast.awards && cast.awards.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-1">
            <AwardBadge awards={cast.awards} />
          </div>
        )}
        
        {/* Cast description */}
        {cast.description && (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <p>{cast.description}</p>
          </div>
        )}
      </div>
      
      {/* Tab sections for Comments and Related Casts */}
      <Tabs defaultValue="comments" className="mt-8">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="comments">Comments</TabsTrigger>
          <TabsTrigger value="related">Related Casts</TabsTrigger>
        </TabsList>
        
        <TabsContent value="comments" className="mt-0">
          <CommentSection castId={parseInt(id as string)} />
        </TabsContent>
        
        <TabsContent value="related" className="mt-0">
          <div className="text-center py-8 text-muted-foreground">
            <p>Related casts feature coming soon!</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}