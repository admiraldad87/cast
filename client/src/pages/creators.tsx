import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Link } from 'wouter';
import { Video, Heart, Search } from 'lucide-react';
import type { Creator } from '@db/schema';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useState } from 'react';
import Masonry from 'react-masonry-css';

const creatorTypes = [
  { value: 'all', label: 'All Creators' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'facebook', label: 'Facebook' }
];

export default function CreatorsPage() {
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('all');

  const { data: creators, isLoading } = useQuery<Creator[]>({
    queryKey: ['/api/creators'],
  });

  const { data: creatorStats } = useQuery<Record<number, { totalCasts: number, totalLikes: number }>>({
    queryKey: ['/api/creators/stats'],
  });

  // Filter creators based on search and type
  const filteredCreators = creators?.filter(creator => {
    const matchesSearch = search.toLowerCase() === '' || 
      creator.creator_channel_name.toLowerCase().includes(search.toLowerCase()) ||
      creator.creator_channel_description?.toLowerCase().includes(search.toLowerCase());

    const matchesType = selectedType === 'all' || 
      (selectedType === 'youtube' && creator.creator_channel_youtube) ||
      (selectedType === 'tiktok' && creator.creator_channel_tiktok) ||
      (selectedType === 'instagram' && creator.creator_channel_instagram) ||
      (selectedType === 'facebook' && creator.creator_channel_facebook);

    return matchesSearch && matchesType;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      {/* Header Section */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-2">
          <h1 className="text-4xl font-bold">Fishing Content Creators</h1>
          <p className="text-muted-foreground text-lg">
            Discover amazing fishing enthusiasts sharing their best catches and techniques
          </p>
        </div>

        {/* Search and Filter Section */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search creators..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <ToggleGroup 
            type="single" 
            value={selectedType}
            onValueChange={(value) => value && setSelectedType(value)}
            className="flex flex-wrap gap-2"
          >
            {creatorTypes.map(type => (
              <ToggleGroupItem 
                key={type.value} 
                value={type.value}
                className="px-3 py-2"
              >
                {type.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </div>

      {/* Creators Grid */}
      <Masonry
        breakpointCols={{
          default: 3,
          1100: 2,
          700: 1
        }}
        className="flex -ml-6"
        columnClassName="pl-6"
      >
        {filteredCreators?.map((creator) => (
          <Link key={creator.id} href={`/creator/${creator.id}`}>
            <Card className="group mb-6 p-4 h-full transition-all hover:shadow-lg hover:scale-[1.02] bg-white border-orange-200/40 rounded-xl">
              <div className="flex flex-col h-full space-y-4">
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

                {/* Social Links */}
                <div className="flex flex-wrap gap-2">
                  {creator.creator_channel_youtube && (
                    <span className="text-xs px-2 py-1 rounded-full bg-red-50 text-red-600">
                      YouTube
                    </span>
                  )}
                  {creator.creator_channel_tiktok && (
                    <span className="text-xs px-2 py-1 rounded-full bg-gray-50 text-gray-600">
                      TikTok
                    </span>
                  )}
                  {creator.creator_channel_instagram && (
                    <span className="text-xs px-2 py-1 rounded-full bg-pink-50 text-pink-600">
                      Instagram
                    </span>
                  )}
                  {creator.creator_channel_facebook && (
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-600">
                      Facebook
                    </span>
                  )}
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 mt-auto">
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
              </div>
            </Card>
          </Link>
        ))}
      </Masonry>
    </div>
  );
}