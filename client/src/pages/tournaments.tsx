import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Users, Trophy, MapPin, DollarSign, Clock, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { useUser } from '@/hooks/use-user';

interface Tournament {
  id: number;
  name: string;
  description: string | null;
  startDate: string;
  endDate: string;
  registrationStartDate: string;
  registrationEndDate: string;
  location: string | null;
  maxParticipants: number | null;
  entryFee: number | null;
  prizePool: number | null;
  status: 'draft' | 'open' | 'in-progress' | 'completed' | 'cancelled';
  tournamentType: 'standard' | 'team' | 'special';
  logoUrl: string | null;
  bannerUrl: string | null;
  isPrivate: boolean;
}

function TournamentGrid({ tournaments }: { tournaments: Tournament[] }) {
  const [, setLocation] = useLocation();

  const handleTournamentClick = (tournament: Tournament) => {
    setLocation(`/tournaments/${tournament.id}`);
  };

  if (tournaments.length === 0) {
    return (
      <div className="text-center py-12">
        <Trophy className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">No tournaments found</h3>
        <p className="text-gray-500">Check back later for upcoming tournaments.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {tournaments.map((tournament) => (
        <Card 
          key={tournament.id} 
          className="cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => handleTournamentClick(tournament)}
        >
          {tournament.bannerUrl && (
            <div className="h-48 bg-gray-200 relative">
              <img 
                src={tournament.bannerUrl} 
                alt={tournament.name}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          
          <CardHeader>
            <div className="flex justify-between items-start mb-2">
              <CardTitle className="text-xl">{tournament.name}</CardTitle>
              <Badge variant={
                tournament.status === 'open' ? 'default' :
                tournament.status === 'in-progress' ? 'secondary' :
                tournament.status === 'completed' ? 'outline' : 'destructive'
              }>
                {tournament.status.replace('-', ' ')}
              </Badge>
            </div>
            {tournament.description && (
              <CardDescription>{tournament.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center text-sm text-gray-600">
                <Calendar className="h-4 w-4 mr-2" />
                {format(new Date(tournament.startDate), 'MMM dd, yyyy')}
              </div>
              
              {tournament.location && (
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="h-4 w-4 mr-2" />
                  {tournament.location}
                </div>
              )}
              
              <div className="flex items-center text-sm text-gray-600">
                <Users className="h-4 w-4 mr-2" />
                {tournament.maxParticipants ? `${tournament.maxParticipants} max participants` : 'Unlimited participants'}
              </div>
              
              {tournament.entryFee && (
                <div className="flex items-center text-sm text-gray-600">
                  <DollarSign className="h-4 w-4 mr-2" />
                  ${tournament.entryFee} entry fee
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function TournamentsPage() {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [, setLocation] = useLocation();
  const { user } = useUser();

  // Query to fetch public tournaments
  const {
    data: tournaments = [] as Tournament[],
    isLoading,
    error
  } = useQuery({
    queryKey: ['/api/tournaments/public'],
    queryFn: async () => {
      const response = await fetch('/api/tournaments/public');
      if (!response.ok) throw new Error('Failed to fetch tournaments');
      return response.json();
    }
  });

  // Query to fetch user's tournaments
  const {
    data: myTournaments = [] as Tournament[],
    isLoading: isLoadingMyTournaments,
    error: myTournamentsError
  } = useQuery({
    queryKey: ['/api/tournaments/my-tournaments'],
    queryFn: async () => {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/tournaments/my-tournaments', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch my tournaments');
      return response.json();
    },
    enabled: !!user // Only fetch when user is authenticated
  });

  const filterTournaments = (status: string) => {
    const now = new Date();
    
    return tournaments.filter(tournament => {
      const startDate = new Date(tournament.startDate);
      const endDate = new Date(tournament.endDate);
      
      switch (status) {
        case 'upcoming':
          return startDate > now && tournament.status === 'open';
        case 'active':
          return startDate <= now && endDate >= now && tournament.status === 'in-progress';
        case 'completed':
          return tournament.status === 'completed';
        default:
          return true;
      }
    });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading tournaments</h3>
          <p className="text-gray-500">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold mb-2">Fishing Tournaments</h1>
          <p className="text-gray-600 text-lg">
            Join competitive fishing tournaments and showcase your angling skills
          </p>
        </div>
        {user && (
          <Button 
            onClick={() => setLocation('/tournaments/create')}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Create Tournament
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-8">
        <TabsList className={`grid w-full ${user ? 'grid-cols-4' : 'grid-cols-3'}`}>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          {user && (
            <TabsTrigger value="my-tournaments">My Tournaments</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="upcoming">
          <TournamentGrid tournaments={filterTournaments('upcoming')} />
        </TabsContent>

        <TabsContent value="active">
          <TournamentGrid tournaments={filterTournaments('active')} />
        </TabsContent>

        <TabsContent value="completed">
          <TournamentGrid tournaments={filterTournaments('completed')} />
        </TabsContent>

        {user && (
          <TabsContent value="my-tournaments">
            {isLoadingMyTournaments ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : myTournamentsError ? (
              <div className="text-center py-12">
                <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading your tournaments</h3>
                <p className="text-gray-500">Please try refreshing the page.</p>
              </div>
            ) : (
              <TournamentGrid tournaments={myTournaments} />
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}