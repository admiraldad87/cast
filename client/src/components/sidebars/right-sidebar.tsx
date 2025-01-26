import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { Creator } from '@db/schema';

export default function RightSidebar() {
  const { data: topCreators } = useQuery<Creator[]>({
    queryKey: ['/api/creators/top'],
  });

  return (
    <div className="w-64 p-4 hidden lg:block">
      <h2 className="text-lg font-semibold mb-4">Top Creators</h2>
      <div className="space-y-4">
        {topCreators?.map((creator) => (
          <Card key={creator.id} className="p-4">
            <div className="flex items-center space-x-4">
              <Avatar>
                <AvatarImage src={creator.avatarUrl} />
                <AvatarFallback>{creator.name[0]}</AvatarFallback>
              </Avatar>
              <div>
                <h3 className="font-medium">{creator.name}</h3>
                <p className="text-sm text-muted-foreground">{creator.bio}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
