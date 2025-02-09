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
      <div className="space-y-5">
        {topCreators?.map((creator) => (
          <Link key={creator.id} href={`/creator/${creator.id}`}>
            <Card className="p-3 mb-[5px] transition-colors hover:bg-orange-50/40 cursor-pointer border border-orange-200/40 rounded-xl shadow-sm bg-white">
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
          </Link>
        ))}
      </div>
    </div>
  );
}