import { useParams, useLocation } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Calendar, Users, Trophy, MapPin, DollarSign, Clock, ArrowLeft, UserPlus, Edit } from 'lucide-react';
import { format } from 'date-fns';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';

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
  entryFee: string | null;
  prizePool: string | null;
  status: 'draft' | 'open' | 'in-progress' | 'completed' | 'cancelled';
  tournamentType: 'standard' | 'team' | 'special';
  logoUrl: string | null;
  bannerUrl: string | null;
  isPrivate: boolean;
  rules: string | null;
  paymentMethod: string | null;
  requiresPayment: boolean;
  paymentInstructions: string | null;
  createdBy: number;
}

interface Participant {
  id: number;
  userId: number;
  registeredAt: string;
  user: {
    id: number;
    username: string;
    avatarUrl: string | null;
  };
}

export default function TournamentDetailPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const { toast } = useToast();

  const tournamentId = parseInt(id || '0');

  // Query to fetch tournament details
  const {
    data: tournament,
    isLoading: tournamentLoading,
    error: tournamentError
  } = useQuery({
    queryKey: ['/api/tournaments', tournamentId],
    queryFn: async () => {
      const response = await fetch(`/api/tournaments/${tournamentId}`);
      if (!response.ok) throw new Error('Failed to fetch tournament');
      return response.json();
    },
    enabled: !!tournamentId
  });

  // Query to fetch tournament participants
  const {
    data: participants = [] as Participant[],
    isLoading: participantsLoading
  } = useQuery({
    queryKey: ['/api/tournaments', tournamentId, 'participants'],
    queryFn: async () => {
      const response = await fetch(`/api/tournaments/${tournamentId}/participants`);
      if (!response.ok) throw new Error('Failed to fetch participants');
      return response.json();
    },
    enabled: !!tournamentId
  });

  // Mutation for tournament registration
  const registrationMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/tournaments/${tournamentId}/register`);
    },
    onSuccess: () => {
      toast({
        title: "Registration Successful",
        description: "You have been registered for the tournament!",
      });
      // Invalidate participants query to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments', tournamentId, 'participants'] });
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Failed to register for tournament",
        variant: "destructive",
      });
    }
  });

  const handleRegister = () => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to register for tournaments",
        variant: "destructive",
      });
      return;
    }
    registrationMutation.mutate();
  };

  const canRegister = () => {
    if (!user || !tournament) return false;
    
    const now = new Date();
    const registrationStart = new Date(tournament.registrationStartDate);
    const registrationEnd = new Date(tournament.registrationEndDate);
    
    // Check if registration is open
    if (now < registrationStart || now > registrationEnd) return false;
    
    // Check if tournament is open status
    if (tournament.status !== 'open') return false;
    
    // Check if user is already registered
    const isAlreadyRegistered = participants.some((p: Participant) => p.userId === user.id);
    if (isAlreadyRegistered) return false;
    
    // Check if tournament is full
    if (tournament.maxParticipants && participants.length >= tournament.maxParticipants) return false;
    
    return true;
  };

  const isUserRegistered = () => {
    if (!user) return false;
    return participants.some((p: Participant) => p.userId === user.id);
  };

  if (tournamentLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (tournamentError || !tournament) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Tournament not found</h3>
          <p className="text-gray-500 mb-4">The tournament you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => setLocation('/tournaments')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Tournaments
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <Button variant="ghost" onClick={() => setLocation('/tournaments')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Tournaments
        </Button>
      </div>

      {/* Tournament Banner */}
      {tournament.bannerUrl && (
        <div className="h-64 bg-gray-200 rounded-lg mb-8 overflow-hidden">
          <img 
            src={tournament.bannerUrl} 
            alt={tournament.name}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tournament Header */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start mb-2">
                <CardTitle className="text-3xl">{tournament.name}</CardTitle>
                <div className="flex items-center gap-2">
                  {user && tournament.createdBy === user.id && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setLocation(`/tournaments/${tournament.id}/edit`)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Edit Tournament
                    </Button>
                  )}
                  <Badge variant={
                    tournament.status === 'open' ? 'default' :
                    tournament.status === 'in-progress' ? 'secondary' :
                    tournament.status === 'completed' ? 'outline' : 'destructive'
                  }>
                    {tournament.status.replace('-', ' ')}
                  </Badge>
                </div>
              </div>
              {tournament.description && (
                <CardDescription className="text-base">{tournament.description}</CardDescription>
              )}
            </CardHeader>
          </Card>

          {/* Tournament Details */}
          <Card>
            <CardHeader>
              <CardTitle>Tournament Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center text-sm">
                  <Calendar className="h-4 w-4 mr-3 text-muted-foreground" />
                  <div>
                    <div className="font-medium">Tournament Dates</div>
                    <div className="text-muted-foreground">
                      {format(new Date(tournament.startDate), 'MMM dd, yyyy')} - {format(new Date(tournament.endDate), 'MMM dd, yyyy')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center text-sm">
                  <Clock className="h-4 w-4 mr-3 text-muted-foreground" />
                  <div>
                    <div className="font-medium">Registration Period</div>
                    <div className="text-muted-foreground">
                      {format(new Date(tournament.registrationStartDate), 'MMM dd')} - {format(new Date(tournament.registrationEndDate), 'MMM dd')}
                    </div>
                  </div>
                </div>

                {tournament.location && (
                  <div className="flex items-center text-sm">
                    <MapPin className="h-4 w-4 mr-3 text-muted-foreground" />
                    <div>
                      <div className="font-medium">Location</div>
                      <div className="text-muted-foreground">{tournament.location}</div>
                    </div>
                  </div>
                )}

                <div className="flex items-center text-sm">
                  <Users className="h-4 w-4 mr-3 text-muted-foreground" />
                  <div>
                    <div className="font-medium">Participants</div>
                    <div className="text-muted-foreground">
                      {participants.length}{tournament.maxParticipants ? ` / ${tournament.maxParticipants}` : ''} registered
                    </div>
                  </div>
                </div>

                {tournament.entryFee && parseFloat(tournament.entryFee) > 0 && (
                  <div className="flex items-center text-sm">
                    <DollarSign className="h-4 w-4 mr-3 text-muted-foreground" />
                    <div>
                      <div className="font-medium">Entry Fee</div>
                      <div className="text-muted-foreground">${tournament.entryFee}</div>
                    </div>
                  </div>
                )}

                {tournament.prizePool && parseFloat(tournament.prizePool) > 0 && (
                  <div className="flex items-center text-sm">
                    <Trophy className="h-4 w-4 mr-3 text-muted-foreground" />
                    <div>
                      <div className="font-medium">Prize Pool</div>
                      <div className="text-muted-foreground">${tournament.prizePool}</div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Rules */}
          {tournament.rules && (
            <Card>
              <CardHeader>
                <CardTitle>Rules & Regulations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none">
                  <p className="whitespace-pre-wrap">{tournament.rules}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Payment Instructions */}
          {tournament.paymentInstructions && (
            <Card>
              <CardHeader>
                <CardTitle>Payment Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none">
                  <p className="whitespace-pre-wrap">{tournament.paymentInstructions}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Registration Card */}
          <Card>
            <CardHeader>
              <CardTitle>Registration</CardTitle>
            </CardHeader>
            <CardContent>
              {isUserRegistered() ? (
                <div className="text-center py-4">
                  <div className="text-green-600 font-medium mb-2">You're registered!</div>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    Registered
                  </Badge>
                </div>
              ) : canRegister() ? (
                <Button 
                  onClick={handleRegister} 
                  className="w-full"
                  disabled={registrationMutation.isPending}
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  {registrationMutation.isPending ? 'Registering...' : 'Register Now'}
                </Button>
              ) : (
                <div className="text-center py-4">
                  <div className="text-muted-foreground text-sm">
                    {!user ? 'Login required to register' :
                     tournament.status !== 'open' ? 'Registration not available' :
                     new Date() < new Date(tournament.registrationStartDate) ? 'Registration not yet open' :
                     new Date() > new Date(tournament.registrationEndDate) ? 'Registration closed' :
                     tournament.maxParticipants && participants.length >= tournament.maxParticipants ? 'Tournament is full' :
                     'Registration not available'}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Participants */}
          <Card>
            <CardHeader>
              <CardTitle>Participants ({participants.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {participantsLoading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                </div>
              ) : participants.length > 0 ? (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {participants.map((participant) => (
                    <div key={participant.id} className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
                        {participant.user.avatarUrl ? (
                          <img 
                            src={participant.user.avatarUrl} 
                            alt={participant.user.username}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-medium">
                            {participant.user.username.charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">
                          {participant.user.username}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Registered {format(new Date(participant.registeredAt), 'MMM dd')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground text-sm">
                  No participants yet
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}