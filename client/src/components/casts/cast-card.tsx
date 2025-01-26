import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Heart } from 'lucide-react';
import type { Cast } from '@db/schema';
import { useCasts } from '@/hooks/use-casts';

interface CastCardProps {
  cast: Cast;
  className?: string;
}

export default function CastCard({ cast, className }: CastCardProps) {
  const { likeCast } = useCasts();

  return (
    <Card className={`overflow-hidden transition-all hover:shadow-lg ${className}`}>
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
        <div className="aspect-video relative overflow-hidden rounded-md bg-muted">
          <img 
            src={cast.thumbnailUrl} 
            alt={cast.title}
            className="object-cover w-full h-full"
            loading="lazy"
          />
        </div>
        <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{cast.description}</p>
      </CardContent>

      <CardFooter>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => likeCast(cast.id)}
          className="ml-auto"
        >
          <Heart className="h-4 w-4 mr-2" />
          {cast.likes}
        </Button>
      </CardFooter>
    </Card>
  );
}