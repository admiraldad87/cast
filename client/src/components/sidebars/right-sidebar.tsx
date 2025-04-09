import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { Creator } from '@db/schema';

export default function RightSidebar() {
  const { data: topCreators } = useQuery<Creator[]>({
    queryKey: ['/api/creators/top'],
  });

  return (
    <div className="w-[243px] p-4 hidden lg:block">
      <h2 className="text-lg font-semibold mb-4">Top  Creators</h2>
      <div className="space-y-[2px]">
        {topCreators?.map((creator) => (
          <Link key={creator.id} href={creator.creator_channel_name ? `/creator/@${encodeURIComponent(creator.creator_channel_name.replace(/\s+/g, ''))}` : `/creator/${creator.id}`}>
            <div className="flip-card">
              <div className="flip-card-inner">
                <div className="flip-card-front">
                  <Card className="p-3 mb-[5px] transition-colors cursor-pointer border border-orange-200/40 rounded-xl shadow-sm bg-white">
                    <div className="flex items-center space-x-4">
                      <Avatar>
                        <AvatarImage src={creator.avatarUrl || undefined} />
                        <AvatarFallback>{creator.creator_channel_name[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-medium">{creator.creator_channel_name}</h3>
                        {creator.creator_channel_description && (
                          <p className="text-sm text-muted-foreground line-clamp-1">
                            {creator.creator_channel_description}
                          </p>
                        )}
                      </div>
                    </div>
                  </Card>
                </div>
                <div className="flip-card-back">
                  <Card className="p-3 mb-[5px] h-full border border-orange-200/40 rounded-xl shadow-sm bg-white">
                    <div className="latest-cast flex gap-2">
                      {creator.latestCast && (
                        <>
                          {creator.latestCast.thumbnailUrl && (
                            <div className="flex-shrink-0">
                              <img 
                                src={creator.latestCast.thumbnailUrl} 
                                alt="Latest cast thumbnail" 
                                className="w-16 h-16 object-cover rounded-md"
                              />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-medium line-clamp-1">{creator.latestCast.title}</h4>
                            {creator.latestCast.description && (
                              <p className="text-[11px] text-muted-foreground line-clamp-2">
                                {creator.latestCast.description}
                              </p>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  </Card>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}