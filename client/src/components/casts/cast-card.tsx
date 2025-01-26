import { useState } from 'react';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Heart } from 'lucide-react';
import type { Cast } from '@db/schema';
import { useCasts } from '@/hooks/use-casts';
import { useCollections } from '@/hooks/use-collections';
import CollectionModal from '@/components/collections/collection-modal';

interface CastCardProps {
  cast: Cast & {
    creator?: {
      name?: string;
      avatarUrl?: string;
    };
  };
  className?: string;
}

export default function CastCard({ cast, className }: CastCardProps) {
  const [isCollectionModalOpen, setIsCollectionModalOpen] = useState(false);
  const { likeCast } = useCasts();
  const { isCastInCollection } = useCollections();
  const isInCollection = isCastInCollection(cast.id);

  return (
    <>
      <Card className={`overflow-hidden transition-all hover:shadow-lg ${className}`}>
        <CardHeader className="flex flex-row items-center space-x-4">
          <Avatar>
            <AvatarImage src={cast.creator?.avatarUrl} />
            <AvatarFallback>{cast.creator?.name?.[0] || '?'}</AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-semibold">{cast.title}</h3>
            <p className="text-sm text-muted-foreground">{cast.creator?.name}</p>
          </div>
        </CardHeader>

        <CardContent>
          <div className="aspect-video relative overflow-hidden rounded-md bg-muted">
            {cast.thumbnailUrl && (
              <img 
                src={cast.thumbnailUrl} 
                alt={cast.title}
                className="object-cover w-full h-full"
                loading="lazy"
              />
            )}
          </div>
          <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{cast.description}</p>
        </CardContent>

        <CardFooter>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCollectionModalOpen(true)}
            className={`ml-auto gap-2 ${isInCollection ? 'text-red-500 hover:text-red-600' : ''}`}
          >
            <Heart 
              className={`h-4 w-4 ${isInCollection ? 'fill-current' : ''}`} 
            />
            <span>{cast.likes || 0}</span>
          </Button>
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