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
    error,
  } = useQuery<Tournament[]>({
    queryKey: ['/api/tournaments/public'],
    retry: 1,
  });

  const getStatusBadge = (status: string) => {
    const colors = {
      draft: 'bg-gray-500',
      open: 'bg-green-500',
      'in-progress': 'bg-blue-500',
      completed: 'bg-purple-500',
      cancelled: 'bg-red-500',
    };
    return (
      <Badge className={`${colors[status as keyof typeof colors]} text-white`}>
        {status.replace('-', ' ').toUpperCase()}
      </Badge>
    );
  };

  const getTypeBadge = (type: string) => {
    const colors = {
      standard: 'bg-blue-100 text-blue-800',
      team: 'bg-green-100 text-green-800',
      special: 'bg-purple-100 text-purple-800',
    };
    return (
      <Badge variant="outline" className={colors[type as keyof typeof colors]}>
        {type.toUpperCase()}
      </Badge>
    );
  };

  const filterTournaments = (status: string) => {
    const now = new Date();
    switch (status) {
      case 'upcoming':
        return tournaments.filter(t => 
          (t.status === 'open' || t.status === 'draft') && 
          new Date(t.startDate) > now
        );
      case 'active':
        return tournaments.filter(t => t.status === 'in-progress');
      case 'completed':
        return tournaments.filter(t => t.status === 'completed');
      default:
        return tournaments;
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-64 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-500 mb-4">Error Loading Tournaments</h1>
          <p className="text-gray-600">
            {error instanceof Error ? error.message : 'An unknown error occurred'}
          </p>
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
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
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
      </Tabs>
    </div>
  );
}

function TournamentCard({ tournament }: { tournament: Tournament }) {
  const [location, setLocation] = useLocation();

  const getStatusBadge = (status: string) => {
    const colors = {
      draft: 'bg-gray-500',
      open: 'bg-green-500',
      'in-progress': 'bg-blue-500',
      completed: 'bg-purple-500',
      cancelled: 'bg-red-500',
    };
    return (
      <Badge className={`${colors[status as keyof typeof colors]} text-white`}>
        {status.replace('-', ' ').toUpperCase()}
      </Badge>
    );
  };

  const getTypeBadge = (type: string) => {
    const colors = {
      standard: 'bg-blue-100 text-blue-800',
      team: 'bg-green-100 text-green-800',
      special: 'bg-purple-100 text-purple-800',
    };
    return (
      <Badge variant="outline" className={colors[type as keyof typeof colors]}>
        {type.toUpperCase()}
      </Badge>
    );
  };

  const isRegistrationOpen = () => {
    const now = new Date();
    const regStart = new Date(tournament.registrationStartDate);
    const regEnd = new Date(tournament.registrationEndDate);
    return now >= regStart && now <= regEnd && tournament.status === 'open';
  };

  const handleTournamentClick = () => {
    setLocation(`/tournament/${tournament.id}`);
  };

  const handleRegisterClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLocation(`/tournament/${tournament.id}`);
  };

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer" onClick={handleTournamentClick}>
      {tournament.bannerUrl && (
        <div className="h-48 bg-gray-200 relative">
          <img 
            src={tournament.bannerUrl} 
            alt={tournament.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2 right-2 flex gap-2">
            {getStatusBadge(tournament.status)}
            {getTypeBadge(tournament.tournamentType)}
          </div>
        </div>
      )}
      
      <CardHeader>
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="text-xl mb-1">{tournament.name}</CardTitle>
            {tournament.description && (
              <CardDescription className="line-clamp-2">
                {tournament.description}
              </CardDescription>
            )}
          </div>
          {!tournament.bannerUrl && (
            <div className="flex gap-2 ml-4">
              {getStatusBadge(tournament.status)}
              {getTypeBadge(tournament.tournamentType)}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <span>{format(new Date(tournament.startDate), 'MMM dd, yyyy')}</span>
          </div>
          
          {tournament.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gray-500" />
              <span className="truncate">{tournament.location}</span>
            </div>
          )}
          
          {tournament.maxParticipants && (
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-gray-500" />
              <span>{tournament.maxParticipants} max</span>
            </div>
          )}
          
          {tournament.entryFee !== null && (
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-gray-500" />
              <span>${parseFloat(tournament.entryFee.toString()).toFixed(2)}</span>
            </div>
          )}
        </div>

        {tournament.prizePool && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-600" />
              <span className="font-medium text-yellow-800">
                Prize Pool: ${parseFloat(tournament.prizePool.toString()).toFixed(2)}
              </span>
            </div>
          </div>
        )}

        <div className="space-y-2">
          {isRegistrationOpen() ? (
            <Button className="w-full" size="sm" onClick={handleRegisterClick}>
              Register Now
            </Button>
          ) : tournament.status === 'open' ? (
            <div className="text-center text-sm text-gray-500 py-2">
              <Clock className="h-4 w-4 inline mr-1" />
              Registration opens {format(new Date(tournament.registrationStartDate), 'MMM dd, yyyy')}
            </div>
          ) : (
            <Button variant="outline" className="w-full" size="sm" onClick={handleRegisterClick}>
              View Details
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}