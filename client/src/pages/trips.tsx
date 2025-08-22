import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { useUser } from '@/hooks/use-user';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  MapPin, 
  Calendar, 
  Fish, 
  Heart, 
  MessageCircle, 
  Plus, 
  Timer,
  Route,
  TrendingUp
} from 'lucide-react';
import { format } from 'date-fns';

interface Trip {
  id: number;
  title: string;
  description: string;
  startDateTime: string;
  endDateTime?: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  isPublic: boolean;
  difficulty?: 'easy' | 'moderate' | 'hard' | 'expert';
  tags: string[];
  photoUrls: string[];
  totalDistance?: number;
  totalDuration?: number;
  viewCount: number;
  likeCount: number;
  createdAt: string;
  userId: number;
  user?: {
    username: string;
    avatarUrl?: string;
  };
  statistics?: {
    totalCatches: number;
    totalDistance?: number;
    totalDuration?: number;
    uniqueSpeciesCaught: number;
  };
  waypointCount: number;
  catchCount: number;
}

interface TripsResponse {
  trips: Trip[];
  pagination: {
    page: number;
    limit: number;
    hasMore: boolean;
  };
}

const statusColors = {
  planned: 'bg-blue-100 text-blue-800',
  active: 'bg-green-100 text-green-800',
  completed: 'bg-gray-100 text-gray-800',
  cancelled: 'bg-red-100 text-red-800'
};

const difficultyColors = {
  easy: 'bg-green-100 text-green-800',
  moderate: 'bg-yellow-100 text-yellow-800',
  hard: 'bg-orange-100 text-orange-800',
  expert: 'bg-red-100 text-red-800'
};

function TripCard({ trip }: { trip: Trip }) {
  const formatDuration = (minutes?: number) => {
    if (!minutes) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatDistance = (miles?: number) => {
    if (!miles) return 'N/A';
    return `${miles} miles`;
  };

  return (
    <Card className="hover:shadow-lg transition-shadow duration-200">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <Link href={`/trips/${trip.id}`}>
              <CardTitle className="text-lg hover:text-primary cursor-pointer line-clamp-1">
                {trip.title}
              </CardTitle>
            </Link>
            <div className="flex items-center gap-2 mt-2">
              <Badge className={statusColors[trip.status]}>
                {trip.status}
              </Badge>
              {trip.difficulty && (
                <Badge className={difficultyColors[trip.difficulty]}>
                  {trip.difficulty}
                </Badge>
              )}
            </div>
          </div>
          {trip.photoUrls.length > 0 && (
            <img 
              src={trip.photoUrls[0]} 
              alt={trip.title}
              className="w-16 h-16 rounded-lg object-cover ml-4"
            />
          )}
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {trip.description}
        </p>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center gap-2 text-sm">
            <Fish className="w-4 h-4 text-muted-foreground" />
            <span>{trip.catchCount} catches</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Route className="w-4 h-4 text-muted-foreground" />
            <span>{formatDistance(trip.statistics?.totalDistance)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Timer className="w-4 h-4 text-muted-foreground" />
            <span>{formatDuration(trip.statistics?.totalDuration)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            <span>{trip.waypointCount} waypoints</span>
          </div>
        </div>

        {trip.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {trip.tags.slice(0, 3).map((tag, index) => (
              <Badge key={index} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
            {trip.tags.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{trip.tags.length - 3} more
              </Badge>
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <span>{format(new Date(trip.startDateTime), 'MMM d, yyyy')}</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Heart className="w-4 h-4" />
              <span>{trip.likeCount}</span>
            </div>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <TrendingUp className="w-4 h-4" />
              <span>{trip.viewCount}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function TripsPage() {
  const { user, isLoggedIn } = useUser();
  const [activeTab, setActiveTab] = useState('all');
  const [page, setPage] = useState(1);

  // Fetch all public trips
  const { data: allTripsData, isLoading: allTripsLoading } = useQuery({
    queryKey: ['trips', 'all', page],
    queryFn: async (): Promise<TripsResponse> => {
      const response = await fetch(`/api/trips?page=${page}&limit=12`);
      if (!response.ok) throw new Error('Failed to fetch trips');
      return response.json();
    },
    enabled: activeTab === 'all'
  });

  // Fetch user's trips
  const { data: myTripsData, isLoading: myTripsLoading } = useQuery({
    queryKey: ['trips', 'my', page],
    queryFn: async (): Promise<TripsResponse> => {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/trips/my?page=${page}&limit=12`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) throw new Error('Failed to fetch my trips');
      return response.json();
    },
    enabled: activeTab === 'my' && isLoggedIn
  });

  const currentData = activeTab === 'all' ? allTripsData : myTripsData;
  const isLoading = activeTab === 'all' ? allTripsLoading : myTripsLoading;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Fishing Trips</h1>
          <p className="text-muted-foreground mt-2">
            Discover and share amazing fishing adventures with trail mapping and catch tracking
          </p>
        </div>
        {isLoggedIn && (
          <Link href="/trips/create">
            <Button className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Create Trip
            </Button>
          </Link>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
        <TabsList>
          <TabsTrigger value="all">All Trips</TabsTrigger>
          {isLoggedIn && <TabsTrigger value="my">My Trips</TabsTrigger>}
        </TabsList>

        <TabsContent value="all">
          {allTripsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2 mt-2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : currentData?.trips.length ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {currentData.trips.map((trip) => (
                  <TripCard key={trip.id} trip={trip} />
                ))}
              </div>
              
              {currentData.pagination.hasMore && (
                <div className="text-center mt-8">
                  <Button 
                    onClick={() => setPage(p => p + 1)}
                    variant="outline"
                  >
                    Load More
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <Fish className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No trips found</h3>
              <p className="text-muted-foreground mb-4">
                Be the first to share a fishing adventure!
              </p>
              {isLoggedIn && (
                <Link href="/trips/create">
                  <Button>Create Your First Trip</Button>
                </Link>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="my">
          {myTripsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : currentData?.trips.length ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {currentData.trips.map((trip) => (
                  <TripCard key={trip.id} trip={trip} />
                ))}
              </div>
              
              {currentData.pagination.hasMore && (
                <div className="text-center mt-8">
                  <Button 
                    onClick={() => setPage(p => p + 1)}
                    variant="outline"
                  >
                    Load More
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <Fish className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No trips yet</h3>
              <p className="text-muted-foreground mb-4">
                Start documenting your fishing adventures with interactive maps and catch tracking.
              </p>
              <Link href="/trips/create">
                <Button>Create Your First Trip</Button>
              </Link>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}