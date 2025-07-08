import { useState, useEffect } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCreekFavoriteUsers, type FavoriteUser } from '@/hooks/use-creek-favorites';
import { useUser } from '@/hooks/use-user';
import type { FrontendUser } from '@/types/user';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface FavoriteAvatarsProps {
  creekId: number;
  className?: string;
}

export default function FavoriteAvatars({ creekId, className = '' }: FavoriteAvatarsProps) {
  const { user } = useUser() as { user: FrontendUser | null };
  const { data, isLoading } = useCreekFavoriteUsers(creekId);
  const [favoriteUsers, setFavoriteUsers] = useState<FavoriteUser[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  
  useEffect(() => {
    if (data) {
      setFavoriteUsers(data.users || []);
      setTotalCount(data.totalCount || 0);
    }
  }, [data]);

  if (isLoading) {
    return (
      <div className={`flex items-center gap-1 text-xs text-muted-foreground ${className}`}>
        Loading favorites...
      </div>
    );
  }

  // If there are no favorites
  if (totalCount === 0) {
    return (
      <div className={`flex items-center text-xs text-muted-foreground ${className}`}>
        No one has favorited this creek yet. You could be the first!
      </div>
    );
  }

  // Check if current user has favorited
  const currentUserHasFavorited = user && favoriteUsers.some(favUser => favUser.userId === user.id);

  return (
    <div className={`flex items-center ${className}`}>
      <div className="flex -space-x-2 mr-2">
        {favoriteUsers.map((favUser) => (
          <TooltipProvider key={favUser.userId}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Avatar className="h-6 w-6 border border-background">
                  <AvatarImage
                    src={favUser.avatarUrl || undefined}
                    alt={favUser.username}
                  />
                  <AvatarFallback className="text-xs">
                    {favUser.username ? favUser.username[0]?.toUpperCase() : 'U'}
                  </AvatarFallback>
                </Avatar>
              </TooltipTrigger>
              <TooltipContent side="top">
                {favUser.username}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ))}
      </div>
      
      <span className="text-xs text-muted-foreground">
        {currentUserHasFavorited ? (
          totalCount > 1 ? 
            `You and ${totalCount - 1} ${totalCount === 2 ? 'other' : 'others'} liked this` :
            'You are the only one who liked this'
        ) : (
          totalCount === 0 ? 
            'Be the first to like this creek' :
            `${totalCount} ${totalCount === 1 ? 'person' : 'people'} liked this`
        )}
      </span>
    </div>
  );
}