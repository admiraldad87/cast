import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Heart, MessageCircle } from 'lucide-react';
import type { Cast } from '@db/schema';
import { useCasts } from '@/hooks/use-casts';
import { useState } from 'react';
import CommentSection from '../comments/comment-section';

interface CastCardProps {
  cast: Cast;
}

export default function CastCard({ cast }: CastCardProps) {
  const { likeCast } = useCasts();
  const [showComments, setShowComments] = useState(false);

  return (
    <Card className="overflow-hidden transition-all hover:shadow-lg">
      <CardHeader className="flex flex-row items-center space-x-4">
        <Avatar>
          <AvatarImage src={cast.creator?.avatarUrl} />
          <AvatarFallback>{cast.creator?.name?.[0]}</AvatarFallback>
        </Avatar>
        <div>
          <h3 className="font-semibold">{cast.title}</h3>
          <p className="text-sm text-muted-foreground">{cast.creator?.name}</p>
        </div>
      </CardHeader>

      <CardContent>
        <div className="aspect-video relative overflow-hidden rounded-md">
          <img 
            src={cast.thumbnailUrl} 
            alt={cast.title}
            className="object-cover w-full h-full"
          />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{cast.description}</p>
      </CardContent>

      <CardFooter className="flex justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowComments(!showComments)}
        >
          <MessageCircle className="h-4 w-4 mr-2" />
          Comments
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => likeCast(cast.id)}
        >
          <Heart className="h-4 w-4 mr-2" />
          {cast.likes}
        </Button>
      </CardFooter>

      {showComments && (
        <CardContent className="pt-0">
          <CommentSection castId={cast.id} />
        </CardContent>
      )}
    </Card>
  );
}