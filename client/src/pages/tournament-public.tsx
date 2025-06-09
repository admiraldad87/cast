import { useState } from 'react';
import { useParams, useLocation, Link } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, isAfter, isBefore } from 'date-fns';
import { 
  CalendarIcon, 
  Users, 
  MapPin, 
  DollarSign, 
  Trophy, 
  Clock,
  CheckCircle,
  AlertCircle,
  UserPlus,
  ArrowLeft,
  FileText,
  Target,
  Award,
  Fish
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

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
  rules: string | null;
  status: 'draft' | 'open' | 'in-progress' | 'completed' | 'cancelled';
  isPrivate: boolean;
  tournamentType: 'standard' | 'team' | 'special';
  createdAt: string;
}

interface Participant {
  id: number;
  tournamentId: number;
  userId: number;
  registrationDate: string;
  status: 'registered' | 'confirmed' | 'cancelled';
  user: {
    id: number;
    username: string;
    email: string;
    avatarUrl?: string;
  };
}

interface TournamentResult {
  id: number;
  participantId: number;
  catchCount: number;
  totalWeight: number;
  points: number;
  position: number;
  participant: {
    user: {
      username: string;
      avatarUrl?: string;
    };
  };
}

export default function PublicTournamentPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isRegistering, setIsRegistering] = useState(false);

  const tournamentId = id ? parseInt(id) : null;

  // Fetch tournament data
  const { data: tournament, isLoading: tournamentLoading } = useQuery<Tournament>({
    queryKey: [`/api/tournaments/${tournamentId}`],
    enabled: !!tournamentId,
  });

  // Fetch participants
  const { data: participants = [], isLoading: participantsLoading } = useQuery<Participant[]>({
    queryKey: [`/api/tournaments/${tournamentId}/participants`],
    enabled: !!tournamentId,
  });

  // Fetch leaderboard
  const { data: leaderboard = [], isLoading: leaderboardLoading } = useQuery<TournamentResult[]>({
    queryKey: [`/api/tournaments/${tournamentId}/leaderboard`],
    enabled: !!tournamentId && tournament?.status === 'in-progress',
  });

  // Check user registration status
  const { data: userRegistration } = useQuery<Participant | null>({
    queryKey: [`/api/tournaments/${tournamentId}/my-registration`],
    enabled: !!tournamentId,
  });

  // Register for tournament mutation
  const registerMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/tournaments/${tournamentId}/register`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      toast({
        title: "Registration Successful!",
        description: "You have been registered for this tournament.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments', tournamentId] });
      setIsRegistering(false);
    },
    onError: (error: any) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Unable to register for tournament.",
        variant: "destructive",
      });
      setIsRegistering(false);
    },
  });

  if (tournamentLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="space-y-6">
          <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-64 bg-gray-200 rounded animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="text-center py-8">
            <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="text-lg font-medium mb-2">Tournament Not Found</p>
            <p className="text-gray-500 mb-4">The tournament you're looking for doesn't exist or may have been removed.</p>
            <Button onClick={() => setLocation('/tournaments')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Tournaments
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const now = new Date();
  const registrationOpen = isAfter(now, new Date(tournament.registrationStartDate)) && 
                          isBefore(now, new Date(tournament.registrationEndDate));
  const tournamentActive = tournament.status === 'in-progress';
  const isRegistered = !!userRegistration;
  const canRegister = registrationOpen && !isRegistered && 
                     (!tournament.maxParticipants || participants.length < tournament.maxParticipants);

  const getStatusBadge = () => {
    switch (tournament.status) {
      case 'draft':
        return <Badge variant="outline">Draft</Badge>;
      case 'open':
        return <Badge variant="default">Open for Registration</Badge>;
      case 'in-progress':
        return <Badge variant="default" className="bg-green-600">In Progress</Badge>;
      case 'completed':
        return <Badge variant="outline" className="border-green-600 text-green-600">Completed</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{tournament.status}</Badge>;
    }
  };

  const handleRegister = () => {
    setIsRegistering(true);
    registerMutation.mutate();
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="outline" onClick={() => setLocation('/tournaments')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Tournaments
        </Button>
      </div>

      {/* Tournament Header */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row justify-between items-start gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <CardTitle className="text-2xl">{tournament.name}</CardTitle>
                {getStatusBadge()}
              </div>
              {tournament.description && (
                <CardDescription className="text-base">{tournament.description}</CardDescription>
              )}
            </div>
            <div className="flex flex-col gap-2">
              {canRegister && (
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="lg" className="w-full md:w-auto">
                      <UserPlus className="h-4 w-4 mr-2" />
                      Register Now
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Register for Tournament</DialogTitle>
                      <DialogDescription>
                        Are you sure you want to register for "{tournament.name}"?
                        {tournament.entryFee && parseFloat(tournament.entryFee) > 0 && (
                          <span className="block mt-2 font-medium">
                            Entry Fee: ${parseFloat(tournament.entryFee).toFixed(2)}
                          </span>
                        )}
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsRegistering(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleRegister}
                        disabled={registerMutation.isPending}
                      >
                        {registerMutation.isPending ? 'Registering...' : 'Confirm Registration'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
              {isRegistered && (
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="font-medium">Registered</span>
                  </div>
                  {tournamentActive && (
                    <Button 
                      onClick={() => setLocation(`/tournament/${tournamentId}/submit`)}
                      size="sm"
                    >
                      <Fish className="h-4 w-4 mr-2" />
                      Submit Catch
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-500">Tournament Dates</p>
                <p className="text-sm">
                  {format(new Date(tournament.startDate), 'MMM dd')} - {format(new Date(tournament.endDate), 'MMM dd, yyyy')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-500">Registration</p>
                <p className="text-sm">
                  {format(new Date(tournament.registrationStartDate), 'MMM dd')} - {format(new Date(tournament.registrationEndDate), 'MMM dd')}
                </p>
              </div>
            </div>
            {tournament.location && (
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Location</p>
                  <p className="text-sm">{tournament.location}</p>
                </div>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-gray-500" />
              <div>
                <p className="text-sm font-medium text-gray-500">Participants</p>
                <p className="text-sm">
                  {participants.length}{tournament.maxParticipants && ` / ${tournament.maxParticipants}`}
                </p>
              </div>
            </div>
            {tournament.entryFee && parseFloat(tournament.entryFee) > 0 && (
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Entry Fee</p>
                  <p className="text-sm">${parseFloat(tournament.entryFee).toFixed(2)}</p>
                </div>
              </div>
            )}
            {tournament.prizePool && parseFloat(tournament.prizePool) > 0 && (
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-gray-500" />
                <div>
                  <p className="text-sm font-medium text-gray-500">Prize Pool</p>
                  <p className="text-sm">${parseFloat(tournament.prizePool).toFixed(2)}</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Tournament Tabs */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="participants">Participants</TabsTrigger>
          {(tournamentActive || tournament.status === 'completed') && (
            <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          )}
          {tournament.rules && (
            <TabsTrigger value="rules">Rules</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>Tournament Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold mb-2">Tournament Details</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Type:</span> {tournament.tournamentType}</p>
                    <p><span className="font-medium">Status:</span> {tournament.status}</p>
                    <p><span className="font-medium">Created:</span> {format(new Date(tournament.createdAt), 'MMM dd, yyyy')}</p>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Registration Info</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Registration:</span> {registrationOpen ? 'Open' : 'Closed'}</p>
                    <p><span className="font-medium">Current Participants:</span> {participants.length}</p>
                    {tournament.maxParticipants && (
                      <p><span className="font-medium">Max Participants:</span> {tournament.maxParticipants}</p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="participants">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Registered Participants
              </CardTitle>
              <CardDescription>
                {participants.length} participant{participants.length !== 1 ? 's' : ''} registered
              </CardDescription>
            </CardHeader>
            <CardContent>
              {participantsLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-12 bg-gray-200 rounded animate-pulse"></div>
                  ))}
                </div>
              ) : participants.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p>No participants registered yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {participants.map((participant) => (
                    <Card key={participant.id} className="p-4">
                      <div className="flex items-center gap-3">
                        {participant.user?.avatarUrl && (
                          <img
                            src={participant.user.avatarUrl}
                            alt={participant.user.username}
                            className="w-10 h-10 rounded-full"
                          />
                        )}
                        <div className="flex-1">
                          <p className="font-medium">{participant.user?.username || 'Unknown User'}</p>
                          <p className="text-sm text-gray-500">
                            Registered {format(new Date(participant.registrationDate), 'MMM dd')}
                          </p>
                        </div>
                        <Badge variant={participant.status === 'confirmed' ? 'default' : 'outline'}>
                          {participant.status}
                        </Badge>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {(tournamentActive || tournament.status === 'completed') && (
          <TabsContent value="leaderboard">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5" />
                  Tournament Leaderboard
                </CardTitle>
                <CardDescription>
                  {tournament.status === 'completed' ? 'Final Results' : 'Current Standings'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {leaderboardLoading ? (
                  <div className="space-y-2">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
                    ))}
                  </div>
                ) : leaderboard.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Target className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p className="text-lg font-medium mb-2">No Results Yet</p>
                    <p>Results will appear here as participants submit their catches.</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Rank</TableHead>
                        <TableHead>Participant</TableHead>
                        <TableHead>Catches</TableHead>
                        <TableHead>Total Weight</TableHead>
                        <TableHead>Points</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {leaderboard.map((result: TournamentResult, index) => (
                        <TableRow key={result.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {index < 3 && (
                                <Award className={`h-4 w-4 ${
                                  index === 0 ? 'text-yellow-500' : 
                                  index === 1 ? 'text-gray-400' : 'text-amber-600'
                                }`} />
                              )}
                              #{result.position}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              {result.participant.user.avatarUrl && (
                                <img
                                  src={result.participant.user.avatarUrl}
                                  alt={result.participant.user.username}
                                  className="w-8 h-8 rounded-full"
                                />
                              )}
                              <span className="font-medium">{result.participant.user.username}</span>
                            </div>
                          </TableCell>
                          <TableCell>{result.catchCount}</TableCell>
                          <TableCell>{result.totalWeight.toFixed(2)} lbs</TableCell>
                          <TableCell className="font-medium">{result.points}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {tournament.rules && (
          <TabsContent value="rules">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Tournament Rules
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose max-w-none">
                  <div className="whitespace-pre-wrap text-sm">
                    {tournament.rules}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}