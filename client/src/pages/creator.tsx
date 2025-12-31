import { useQuery } from '@tanstack/react-query';
import { useParams } from 'wouter';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import CreatorCastCard from '@/components/creators/creator-cast-card';
import { Heart, Video, Link as LinkIcon, Users, Filter, Star, BookmarkPlus } from 'lucide-react';
import type { Creator, Cast } from '@db/schema';
import { useState } from 'react';

interface CreatorStats {
  totalCasts: number;
  totalLikes: number; 
  totalShares: number;
  timesCollected: number;
}

export default function CreatorPage() {
  const { id } = useParams<{ id: string }>();
  const [sortBy, setSortBy] = useState('latest');

  const { data: creator, isLoading: creatorLoading } = useQuery<Creator>({
    queryKey: [`/api/creators/${id}`],
  });

  const { data: creatorCasts, isLoading: castsLoading } = useQuery<Cast[]>({
    queryKey: [`/api/creators/${id}/casts`],
  });
  
  // Fetch accurate creator stats that include userCastLikes and collection counts
  const { data: creatorStats, isLoading: statsLoading } = useQuery<Record<number, CreatorStats>>({
    queryKey: ['/api/creators/stats'],
    enabled: !!id,
  });

  if (creatorLoading || castsLoading || statsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (!creator) {
    return <div>Creator not found</div>;
  }

  // Get stats for this specific creator using the numeric creator.id
  const creatorId = creator.id;
  const statsForCreator = creatorStats?.[creatorId];
  
  // Use API stats when available, otherwise fallback to client-side calculation
  const totalCasts = statsForCreator?.totalCasts ?? (creatorCasts?.length ?? 0);
  const totalLikes = statsForCreator?.totalLikes ?? (creatorCasts?.reduce((sum, cast) => sum + (typeof cast.likes === 'number' && !isNaN(cast.likes) ? cast.likes : 0), 0) ?? 0);
  const timesCollected = statsForCreator?.timesCollected ?? 0;

  // Prepare social links
  const socialLinks = [];
  if (creator.creator_channel_youtube) socialLinks.push(creator.creator_channel_youtube);
  if (creator.creator_channel_tiktok) socialLinks.push(creator.creator_channel_tiktok);
  if (creator.creator_channel_instagram) socialLinks.push(creator.creator_channel_instagram);
  if (creator.creator_channel_facebook) socialLinks.push(creator.creator_channel_facebook);
  if (creator.creator_channel_x) socialLinks.push(creator.creator_channel_x);

  return (
    <div className="space-y-8 pb-8">
      {/* Hero section with gradient background */}
      <div className="relative bg-gradient-to-r from-primary/10 via-primary/5 to-background pt-12 pb-6">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8">
            <Avatar className="h-24 w-24 md:h-32 md:w-32 border-4 border-background shadow-xl">
              <AvatarImage src={creator.avatarUrl || undefined} />
              <AvatarFallback>{creator.creator_channel_name[0]}</AvatarFallback>
            </Avatar>

            <div className="flex-1 text-center md:text-left">
              <h1 className="text-3xl md:text-4xl font-bold">{creator.creator_channel_name}</h1>
              {creator.creator_channel_description && (
                <p className="mt-2 text-muted-foreground max-w-2xl">{creator.creator_channel_description}</p>
              )}

              {/* Stats */}
              <div className="flex flex-wrap justify-center md:justify-start gap-6 mt-4">
                <div className="flex items-center gap-2">
                  <Video className="h-5 w-5 text-primary" />
                  <span className="font-medium">{totalCasts} Casts</span>
                </div>
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-red-500" />
                  <span className="font-medium">{totalLikes} Likes</span>
                </div>
                <div className="flex items-center gap-2">
                  <BookmarkPlus className="h-5 w-5 text-green-500" />
                  <span className="font-medium">{timesCollected} Collections</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-500" />
                  <span className="font-medium">{creator.followers || 0} Followers</span>
                </div>
              </div>

              {/* Social Links */}
              {socialLinks.length > 0 && (
                <div className="flex flex-wrap justify-center md:justify-start gap-3 mt-4">
                  {socialLinks.map((link) => {
                    if (!link) return null;
                    try {
                      const url = new URL(link);
                      return (
                        <a
                          key={link}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary/10 hover:bg-primary/20 rounded-full text-sm"
                        >
                          <LinkIcon className="h-3.5 w-3.5" />
                          {url.hostname.replace('www.', '')}
                        </a>
                      );
                    } catch (e) {
                      return null;
                    }
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="max-w-6xl mx-auto px-4">
        {/* Filters and sorting */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold">Latest Casts</h2>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              size="sm"
              className="inline-flex items-center gap-1.5 px-3"
              onClick={() => setSortBy(sortBy === 'latest' ? 'popular' : 'latest')}
            >
              <Filter className="h-4 w-4" />
              Sort by: {sortBy === 'latest' ? 'Latest' : 'Popular'}
            </Button>
          </div>
        </div>

        {/* Creator cast grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {creatorCasts?.map((cast) => {
            const creatorInfo = {
              name: creator.creator_channel_name,
              username: undefined,
              avatarUrl: creator.avatarUrl || undefined,
              creator_channel_name: creator.creator_channel_name,
              creator_channel_description: undefined
            };
            
            // We need to create a new cast object with a creator property matching what the component expects
            const castWithCreator = {
              ...cast,
              creator: creatorInfo
            };
            
            return (
              <CreatorCastCard 
                key={cast.id} 
                cast={castWithCreator} 
                showCreatorInfo={false}
                className="h-full"
              />
            );
          })}
        </div>

        {(!creatorCasts || creatorCasts.length === 0) && (
          <Card className="border-dashed">
            <CardContent className="py-8 text-center text-muted-foreground">
              No casts yet
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}