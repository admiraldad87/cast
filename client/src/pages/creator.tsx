import { useQuery } from '@tanstack/react-query';
import { useParams } from 'wouter';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import CastCard from '@/components/casts/cast-card';
import type { Creator, Cast } from '@db/schema';

export default function CreatorPage() {
  const { id } = useParams<{ id: string }>();

  const { data: creator, isLoading: creatorLoading } = useQuery<Creator>({
    queryKey: [`/api/creators/${id}`],
  });

  const { data: creatorCasts, isLoading: castsLoading } = useQuery<Cast[]>({
    queryKey: [`/api/creators/${id}/casts`],
  });

  if (creatorLoading || castsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (!creator) {
    return <div>Creator not found</div>;
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={creator.avatarUrl} />
              <AvatarFallback>{creator.name[0]}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-3xl font-bold">{creator.name}</h1>
              <p className="text-muted-foreground mt-2">{creator.bio}</p>
              {creator.socialLinks && (
                <div className="flex gap-4 mt-4">
                  {creator.socialLinks.split(',').map((link) => (
                    <a
                      key={link}
                      href={link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      {new URL(link).hostname.replace('www.', '')}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-2xl font-bold mb-6">Casts</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {creatorCasts?.map((cast) => (
            <CastCard key={cast.id} cast={cast} />
          ))}
        </div>
      </div>
    </div>
  );
}
