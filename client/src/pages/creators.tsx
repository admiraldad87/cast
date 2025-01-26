import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Link } from 'wouter';
import { Video, Heart } from 'lucide-react';
import type { Creator } from '@db/schema';

export default function CreatorsPage() {
  const { data: creators, isLoading } = useQuery<Creator[]>({
    queryKey: ['/api/creators'],
  });

  const { data: creatorStats } = useQuery<Record<number, { totalCasts: number, totalLikes: number }>>({
    queryKey: ['/api/creators/stats'],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b pb-8">
        <h1 className="text-4xl font-bold">Fishing Content Creators</h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Discover amazing fishing enthusiasts sharing their best catches and techniques
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {creators?.map((creator) => (
          <Link key={creator.id} href={`/creator/${creator.id}`}>
            <Card className="group p-4 h-full transition-all hover:shadow-lg hover:scale-[1.02] bg-white border-orange-200/40 rounded-xl">
              <div className="flex flex-col h-full">
                {/* Creator Info */}
                <div className="flex items-start gap-4">
                  <Avatar className="h-16 w-16 border-2 border-background shadow-sm">
                    <AvatarImage src={creator.avatarUrl || undefined} />
                    <AvatarFallback>{creator.creator_channel_name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-xl font-semibold truncate group-hover:text-primary transition-colors">
                      {creator.creator_channel_name}
                    </h2>
                    {creator.creator_channel_description && (
                      <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                        {creator.creator_channel_description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4 mt-6">
                  <div className="space-y-1 text-center p-3 rounded-lg bg-orange-50/40">
                    <Video className="h-5 w-5 mx-auto text-primary" />
                    <p className="text-lg font-semibold">
                      {creatorStats?.[creator.id]?.totalCasts || 0}
                    </p>
                    <p className="text-xs text-muted-foreground">Total Casts</p>
                  </div>
                  <div className="space-y-1 text-center p-3 rounded-lg bg-orange-50/40">
                    <Heart className="h-5 w-5 mx-auto text-red-500" />
                    <p className="text-lg font-semibold">
                      {creatorStats?.[creator.id]?.totalLikes || 0}
                    </p>
                    <p className="text-xs text-muted-foreground">Total Likes</p>
                  </div>
                </div>

                {/* Social Links */}
                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t">
                  {creator.creator_channel_youtube && (
                    <span className="text-xs px-2 py-1 rounded-full bg-orange-50/40 text-primary-foreground">
                      YouTube
                    </span>
                  )}
                  {creator.creator_channel_tiktok && (
                    <span className="text-xs px-2 py-1 rounded-full bg-orange-50/40 text-primary-foreground">
                      TikTok
                    </span>
                  )}
                  {creator.creator_channel_instagram && (
                    <span className="text-xs px-2 py-1 rounded-full bg-orange-50/40 text-primary-foreground">
                      Instagram
                    </span>
                  )}
                  {creator.creator_channel_facebook && (
                    <span className="text-xs px-2 py-1 rounded-full bg-orange-50/40 text-primary-foreground">
                      Facebook
                    </span>
                  )}
                  {creator.creator_channel_x && (
                    <span className="text-xs px-2 py-1 rounded-full bg-orange-50/40 text-primary-foreground">
                      X
                    </span>
                  )}
                </div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}