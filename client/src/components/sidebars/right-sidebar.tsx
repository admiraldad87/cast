import { Link } from 'wouter';
import { Card, CardTitle, CardHeader, CardContent, CardFooter, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useRandomCreators } from '@/hooks/use-random-creators';
import { useQuery } from '@tanstack/react-query';
import { Fish, Users, RefreshCw, ExternalLink, Sparkles, Award, Bookmark } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useState, useCallback } from 'react';

export default function RightSidebar() {
  const { creators: randomCreators, isLoading, refetch } = useRandomCreators(3);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Popular creek data
  const { data: popularCreeks } = useQuery({
    queryKey: ['/api/creeks/popular'],
  });
  
  // Interfaces for API responses
  interface UserResponse {
    excludeFromLeaderboard?: boolean;
    [key: string]: any; // Allow other properties
  }
  
  interface UserRankResponse {
    rank?: number;
    [key: string]: any; // Allow other properties
  }
  
  // User data
  const userQuery = useQuery<UserResponse>({
    queryKey: ['/api/user'],
  });
  
  // User rank data for leaderboard
  const userRankQuery = useQuery<UserRankResponse>({
    queryKey: ['/api/bass-coins/leaderboard/user-rank'],
  });

  // Latest tutorial data
  const { data: latestTutorial } = useQuery({
    queryKey: ['/api/tutorials/latest'],
  });

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refetch();
    setTimeout(() => setIsRefreshing(false), 500); // visual feedback
  }, [refetch]);

  return (
    <div className="w-[280px] p-4 hidden lg:flex flex-col space-y-6">
      {/* Discover Creators Section */}
      <Card className="overflow-hidden border-primary/20">
        <CardHeader className="pb-2 pt-4 px-4 bg-gradient-to-r from-primary/10 to-primary/5">
          <div className="flex justify-between items-center">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Discover Creators
            </CardTitle>
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6" 
              onClick={handleRefresh}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <CardDescription className="text-xs">
            Find new fishing creators to follow
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="flex items-center space-x-4 py-2">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {randomCreators?.map((creator) => (
                <Link 
                  key={creator.id} 
                  href={creator.creator_channel_name ? `/creator/@${creator.creator_channel_name.replace(/\s+/g, '')}` : `/creator/${creator.id}`}
                >
                  <div className="p-3 transition-colors hover:bg-primary/5 cursor-pointer">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10 border-2 border-primary/10">
                        <AvatarImage src={creator.avatarUrl || undefined} />
                        <AvatarFallback>{creator.creator_channel_name?.[0] || 'C'}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm truncate flex items-center gap-1">
                          {creator.creator_channel_name}
                          {creator.creator_type && creator.creator_type !== 'mixed' && (
                            <Badge variant="outline" className="ml-1 text-[10px] py-0 px-1.5">
                              {creator.creator_type}
                            </Badge>
                          )}
                        </h3>
                        <div className="flex items-center text-xs text-muted-foreground gap-3">
                          <span className="flex items-center">
                            <Fish className="h-3 w-3 mr-1" /> {creator.castCount || 0}
                          </span>
                          <span className="flex items-center">
                            <Users className="h-3 w-3 mr-1" /> {creator.followerCount || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
        <CardFooter className="p-3 bg-muted/30">
          <Button asChild variant="link" size="sm" className="w-full">
            <Link href="/creators">
              View All Creators
              <ExternalLink className="ml-1 h-3 w-3" />
            </Link>
          </Button>
        </CardFooter>
      </Card>

      {/* Bass Coins Leaderboard Widget */}
      <Card className="overflow-hidden border-primary/20">
        <CardHeader className="pb-2 pt-4 px-4 bg-gradient-to-r from-amber-100/80 to-amber-50/80">
          <div className="flex justify-between items-center">
            <CardTitle className="text-base flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-600" />
              Bass Coins Leaders
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-3">
          {userQuery.data?.excludeFromLeaderboard ? null : (
            <div className="space-y-4">
              <div className="space-y-2">
                {userRankQuery.data?.rank ? (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Your Rank</span>
                      <span className="text-xl font-bold text-amber-600">#{userRankQuery.data.rank}</span>
                    </div>
                    <div className="h-2 bg-amber-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-amber-500 rounded-full transition-all" 
                        style={{ 
                          width: `${Math.max(5, Math.min(100, 100 - ((userRankQuery.data.rank || 100) / 100 * 100)))}%` 
                        }} 
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-center text-muted-foreground">
                    Start earning Bass Coins to join the leaderboard!
                  </p>
                )}
              </div>
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href="/bass-coins">View Full Leaderboard</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Save Favorite Creeks Widget */}
      <Card className="overflow-hidden border-primary/20">
        <CardHeader className="pb-2 pt-4 px-4 bg-gradient-to-r from-blue-100/80 to-blue-50/80">
          <div className="flex justify-between items-center">
            <CardTitle className="text-base flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-blue-600" />
              Track Your Creeks
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-3">
          <div className="text-center p-2">
            <p className="text-sm text-muted-foreground">
              Save your favorite creeks to get real-time updates and reports on water conditions.
            </p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <Link href="/creeks">Explore Creeks</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}