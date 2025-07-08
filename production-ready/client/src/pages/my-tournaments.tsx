import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { 
  Calendar, 
  Users, 
  Trophy, 
  MapPin, 
  DollarSign, 
  MoreVertical, 
  Edit, 
  Trash2, 
  Ban,
  Plus,
  MessageCircle,
  Eye
} from 'lucide-react';
import { format } from 'date-fns';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useLocation } from 'wouter';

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
  participantCount?: number;
  totalRevenue?: number;
}

export default function MyTournamentsPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Query to fetch user's tournaments
  const {
    data: tournaments = [] as Tournament[],
    isLoading,
    error
  } = useQuery({
    queryKey: ['/api/tournaments/my-tournaments'],
    queryFn: async () => {
      const response = await fetch('/api/tournaments/my-tournaments');
      if (!response.ok) throw new Error('Failed to fetch tournaments');
      return response.json();
    },
    enabled: !!user
  });

  // Mutation for cancelling a tournament
  const cancelMutation = useMutation({
    mutationFn: async (tournamentId: number) => {
      return apiRequest('PUT', `/api/tournaments/${tournamentId}/cancel`);
    },
    onSuccess: () => {
      toast({
        title: "Tournament Cancelled",
        description: "The tournament has been successfully cancelled.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments/my-tournaments'] });
    },
    onError: (error: any) => {
      toast({
        title: "Cancellation Failed",
        description: error.message || "Failed to cancel tournament",
        variant: "destructive",
      });
    }
  });

  // Mutation for deleting a tournament
  const deleteMutation = useMutation({
    mutationFn: async (tournamentId: number) => {
      return apiRequest('DELETE', `/api/tournaments/${tournamentId}`);
    },
    onSuccess: () => {
      toast({
        title: "Tournament Deleted",
        description: "The tournament has been removed from public view.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments/my-tournaments'] });
    },
    onError: (error: any) => {
      toast({
        title: "Deletion Failed",
        description: error.message || "Failed to delete tournament",
        variant: "destructive",
      });
    }
  });

  const handleCancel = (tournamentId: number) => {
    cancelMutation.mutate(tournamentId);
  };

  const handleDelete = (tournamentId: number) => {
    deleteMutation.mutate(tournamentId);
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'draft': return 'secondary';
      case 'open': return 'default';
      case 'in-progress': return 'destructive';
      case 'completed': return 'outline';
      case 'cancelled': return 'destructive';
      default: return 'secondary';
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Login Required</h3>
          <p className="text-gray-500 mb-4">Please log in to view your tournaments.</p>
          <Button onClick={() => setLocation('/login')}>
            Login
          </Button>
        </div>
      </div>
    );
  }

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
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Tournaments</h3>
          <p className="text-gray-500 mb-4">There was an error loading your tournaments.</p>
          <Button onClick={() => window.location.reload()}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Tournaments</h1>
          <p className="text-gray-600 mt-2">Manage and monitor your tournament creations</p>
        </div>
        <Button onClick={() => setLocation('/tournaments/create')}>
          <Plus className="h-4 w-4 mr-2" />
          Create Tournament
        </Button>
      </div>

      {/* Tournament Grid */}
      {tournaments.length === 0 ? (
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Tournaments Yet</h3>
          <p className="text-gray-500 mb-4">Create your first tournament to get started.</p>
          <Button onClick={() => setLocation('/tournaments/create')}>
            <Plus className="h-4 w-4 mr-2" />
            Create Your First Tournament
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tournaments.map((tournament) => (
            <Card key={tournament.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg line-clamp-2">{tournament.name}</CardTitle>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant={getStatusBadgeColor(tournament.status)}>
                        {tournament.status.replace('-', ' ')}
                      </Badge>
                      {tournament.isPrivate && (
                        <Badge variant="outline">Private</Badge>
                      )}
                    </div>
                  </div>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setLocation(`/tournaments/${tournament.id}`)}>
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setLocation(`/my-tournaments/${tournament.id}/edit`)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setLocation(`/my-tournaments/${tournament.id}/discussions`)}>
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Discussions
                      </DropdownMenuItem>
                      {tournament.status !== 'cancelled' && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                              <Ban className="h-4 w-4 mr-2" />
                              Cancel
                            </DropdownMenuItem>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Cancel Tournament</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to cancel this tournament? This will mark it as cancelled but preserve all data.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>No, Keep It</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleCancel(tournament.id)}>
                                Yes, Cancel Tournament
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-red-600">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Tournament</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete this tournament? This will remove it from public view. Admin data will be preserved.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>No, Keep It</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(tournament.id)} className="bg-red-600 hover:bg-red-700">
                              Yes, Delete Tournament
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {tournament.description && (
                  <CardDescription className="line-clamp-2">
                    {tournament.description}
                  </CardDescription>
                )}

                <div className="space-y-2 text-sm">
                  <div className="flex items-center text-muted-foreground">
                    <Calendar className="h-4 w-4 mr-2" />
                    {format(new Date(tournament.startDate), 'MMM dd')} - {format(new Date(tournament.endDate), 'MMM dd, yyyy')}
                  </div>

                  {tournament.location && (
                    <div className="flex items-center text-muted-foreground">
                      <MapPin className="h-4 w-4 mr-2" />
                      {tournament.location}
                    </div>
                  )}

                  <div className="flex items-center text-muted-foreground">
                    <Users className="h-4 w-4 mr-2" />
                    {tournament.participantCount || 0} participants
                    {tournament.maxParticipants && ` / ${tournament.maxParticipants}`}
                  </div>

                  {tournament.entryFee && parseFloat(tournament.entryFee) > 0 && (
                    <div className="flex items-center text-muted-foreground">
                      <DollarSign className="h-4 w-4 mr-2" />
                      ${tournament.entryFee} entry fee
                    </div>
                  )}

                  {tournament.prizePool && parseFloat(tournament.prizePool) > 0 && (
                    <div className="flex items-center text-muted-foreground">
                      <Trophy className="h-4 w-4 mr-2" />
                      ${tournament.prizePool} prize pool
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => setLocation(`/my-tournaments/${tournament.id}/manage`)}
                  >
                    Manage Tournament
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}