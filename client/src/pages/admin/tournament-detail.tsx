import { useState, useEffect } from 'react';
import { useRoute } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { format } from 'date-fns';
import {
  Calendar,
  MapPin,
  Users,
  DollarSign,
  Trophy,
  ArrowLeft,
  Edit,
  Save,
  X,
  Plus,
  UserPlus,
  Award,
  MessageSquare,
  Settings,
  Mail,
  Download,
  Copy,
  RefreshCw
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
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
  creekId: number | null;
  createdAt: string;
  updatedAt: string;
  createdBy: number;
  isPrivate: boolean;
  tournamentType: 'standard' | 'team' | 'special';
  logoUrl: string | null;
  bannerUrl: string | null;
  isAdminOnly: boolean;
}

interface Participant {
  id: number;
  tournamentId: number;
  userId: number;
  registrationDate: string;
  status: 'registered' | 'confirmed' | 'cancelled';
  teamName?: string;
  user: {
    id: number;
    username: string;
    email: string;
    avatarUrl?: string;
  };
}

const tournamentFormSchema = z.object({
  name: z.string().min(1, 'Tournament name is required'),
  description: z.string().optional(),
  startDate: z.string(),
  endDate: z.string(),
  registrationStartDate: z.string(),
  registrationEndDate: z.string(),
  location: z.string().optional(),
  maxParticipants: z.coerce.number().int().positive().optional(),
  entryFee: z.coerce.number().nonnegative().optional(),
  prizePool: z.coerce.number().nonnegative().optional(),
  rules: z.string().optional(),
  status: z.enum(['draft', 'open', 'in-progress', 'completed', 'cancelled']),
  isPrivate: z.boolean().default(false),
  tournamentType: z.enum(['standard', 'team', 'special']),
  isAdminOnly: z.boolean().default(true),
});

type TournamentFormValues = z.infer<typeof tournamentFormSchema>;

export default function TournamentDetailPage() {
  const [match, params] = useRoute('/admin/tournament/:id');
  const tournamentId = params?.id ? parseInt(params.id) : null;
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Debug logging
  console.log('Tournament Detail Page - match:', match);
  console.log('Tournament Detail Page - params:', params);
  console.log('Tournament Detail Page - tournamentId:', tournamentId);

  // Fetch tournament details
  const {
    data: tournament,
    isLoading: tournamentLoading,
    error: tournamentError,
  } = useQuery<Tournament>({
    queryKey: [`/api/tournaments/${tournamentId}`],
    enabled: !!tournamentId,
  });

  // Fetch tournament participants
  const {
    data: participants = [],
    isLoading: participantsLoading,
  } = useQuery<Participant[]>({
    queryKey: [`/api/tournaments/${tournamentId}/participants`],
    enabled: !!tournamentId,
  });

  // Form for editing tournament
  const form = useForm<TournamentFormValues>({
    resolver: zodResolver(tournamentFormSchema),
    defaultValues: {
      name: '',
      description: '',
      startDate: '',
      endDate: '',
      registrationStartDate: '',
      registrationEndDate: '',
      location: '',
      rules: '',
      status: 'draft',
      isPrivate: false,
      tournamentType: 'standard',
      isAdminOnly: true,
    },
  });

  // Update form when tournament data loads
  useEffect(() => {
    if (tournament) {
      console.log('Resetting form with tournament data:', tournament);
      form.reset({
        name: tournament.name || '',
        description: tournament.description || '',
        startDate: tournament.startDate ? tournament.startDate.substring(0, 10) : '',
        endDate: tournament.endDate ? tournament.endDate.substring(0, 10) : '',
        registrationStartDate: tournament.registrationStartDate ? tournament.registrationStartDate.substring(0, 10) : '',
        registrationEndDate: tournament.registrationEndDate ? tournament.registrationEndDate.substring(0, 10) : '',
        location: tournament.location || '',
        maxParticipants: tournament.maxParticipants || undefined,
        entryFee: tournament.entryFee ? parseFloat(tournament.entryFee) : undefined,
        prizePool: tournament.prizePool ? parseFloat(tournament.prizePool) : undefined,
        rules: tournament.rules || '',
        status: tournament.status,
        isPrivate: tournament.isPrivate,
        tournamentType: tournament.tournamentType,
        isAdminOnly: tournament.isAdminOnly,
      });
    }
  }, [tournament, form]);

  // Mutation for updating tournament
  const updateTournamentMutation = useMutation({
    mutationFn: async (data: TournamentFormValues) => {
      const response = await fetch(`/api/tournaments/${tournamentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update tournament');
      }

      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments', tournamentId] });
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments'] });
      setIsEditing(false);
      toast({
        title: 'Tournament updated',
        description: 'The tournament has been updated successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: TournamentFormValues) => {
    updateTournamentMutation.mutate(data);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft':
        return <Badge variant="outline">Draft</Badge>;
      case 'open':
        return <Badge variant="secondary">Open for Registration</Badge>;
      case 'in-progress':
        return <Badge variant="default">In Progress</Badge>;
      case 'completed':
        return <Badge variant="secondary">Completed</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (!tournamentId) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-500 mb-4">Invalid Tournament ID</h1>
          <Button onClick={() => window.history.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  if (tournamentLoading) {
    return (
      <div className="container mx-auto py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (tournamentError || !tournament) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-500 mb-4">Tournament Not Found</h1>
          <p className="text-gray-600 mb-4">The tournament you're looking for doesn't exist or you don't have permission to view it.</p>
          <Button onClick={() => window.history.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => window.history.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{tournament.name}</h1>
            <div className="flex items-center gap-4 mt-2">
              {getStatusBadge(tournament.status)}
              <span className="text-gray-500 capitalize">{tournament.tournamentType} Tournament</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <Button variant="outline" onClick={() => setIsEditing(false)}>
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
              <Button 
                onClick={() => form.handleSubmit(onSubmit)()}
                disabled={updateTournamentMutation.isPending}
              >
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </Button>
            </>
          ) : (
            <Button onClick={() => setIsEditing(true)}>
              <Edit className="w-4 h-4 mr-2" />
              Edit Tournament
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="participants">Participants ({participants.length})</TabsTrigger>
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {isEditing ? (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Edit Tournament Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tournament Name</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="startDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start Date</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End Date</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="registrationStartDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Registration Start</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="registrationEndDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Registration End</FormLabel>
                            <FormControl>
                              <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="location"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location</FormLabel>
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="maxParticipants"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Participants</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="entryFee"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Entry Fee ($)</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.01" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="prizePool"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Prize Pool ($)</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.01" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Status</FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="draft">Draft</SelectItem>
                                  <SelectItem value="open">Open for Registration</SelectItem>
                                  <SelectItem value="in-progress">In Progress</SelectItem>
                                  <SelectItem value="completed">Completed</SelectItem>
                                  <SelectItem value="cancelled">Cancelled</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="tournamentType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tournament Type</FormLabel>
                            <FormControl>
                              <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="standard">Standard</SelectItem>
                                  <SelectItem value="team">Team</SelectItem>
                                  <SelectItem value="special">Special</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="rules"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rules</FormLabel>
                          <FormControl>
                            <Textarea {...field} rows={4} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </form>
            </Form>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Tournament Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {tournament.description && (
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Description</Label>
                      <p className="mt-1">{tournament.description}</p>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-gray-500" />
                      <div>
                        <Label className="text-sm font-medium text-gray-500">Tournament Dates</Label>
                        <p className="text-sm">
                          {tournament.startDate ? format(new Date(tournament.startDate), 'MMM dd, yyyy') : 'N/A'} -{' '}
                          {tournament.endDate ? format(new Date(tournament.endDate), 'MMM dd, yyyy') : 'N/A'}
                        </p>
                      </div>
                    </div>
                    {tournament.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-gray-500" />
                        <div>
                          <Label className="text-sm font-medium text-gray-500">Location</Label>
                          <p className="text-sm">{tournament.location}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    {tournament.maxParticipants && (
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-gray-500" />
                        <div>
                          <Label className="text-sm font-medium text-gray-500">Max Participants</Label>
                          <p className="text-sm">{tournament.maxParticipants}</p>
                        </div>
                      </div>
                    )}
                    {tournament.entryFee !== null && tournament.entryFee !== undefined && (
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-gray-500" />
                        <div>
                          <Label className="text-sm font-medium text-gray-500">Entry Fee</Label>
                          <p className="text-sm">${parseFloat(tournament.entryFee).toFixed(2)}</p>
                        </div>
                      </div>
                    )}
                    {tournament.prizePool !== null && tournament.prizePool !== undefined && (
                      <div className="flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-gray-500" />
                        <div>
                          <Label className="text-sm font-medium text-gray-500">Prize Pool</Label>
                          <p className="text-sm">${parseFloat(tournament.prizePool).toFixed(2)}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Registration Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Registration Period</Label>
                    <p className="text-sm">
                      {tournament.registrationStartDate ? format(new Date(tournament.registrationStartDate), 'MMM dd, yyyy') : 'N/A'} -{' '}
                      {tournament.registrationEndDate ? format(new Date(tournament.registrationEndDate), 'MMM dd, yyyy') : 'N/A'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-gray-500">Current Participants</Label>
                    <span className="text-sm font-medium">{participants.length}</span>
                  </div>
                  {tournament.maxParticipants && (
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${Math.min((participants.length / tournament.maxParticipants) * 100, 100)}%`,
                        }}
                      ></div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {tournament.rules && !isEditing && (
            <Card>
              <CardHeader>
                <CardTitle>Tournament Rules</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap">{tournament.rules}</div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="participants">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Tournament Participants</span>
                <Button size="sm">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add Participant
                </Button>
              </CardTitle>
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
                  No participants registered yet.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Participant</TableHead>
                      <TableHead>Registration Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {participants.map((participant) => (
                      <TableRow key={participant.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {participant.user?.avatarUrl && (
                              <img
                                src={participant.user.avatarUrl}
                                alt={participant.user.username}
                                className="w-8 h-8 rounded-full"
                              />
                            )}
                            <div>
                              <p className="font-medium">{participant.user?.username || 'Unknown User'}</p>
                              <p className="text-sm text-gray-500">{participant.user?.email || 'No email'}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {participant.registrationDate ? format(new Date(participant.registrationDate), 'MMM dd, yyyy') : 'N/A'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={participant.status === 'confirmed' ? 'default' : 'outline'}>
                            {participant.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            Manage
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leaderboard">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5" />
                Tournament Leaderboard
              </CardTitle>
              <CardDescription>Current standings and results</CardDescription>
            </CardHeader>
            <CardContent>
              {tournament?.status === 'draft' || tournament?.status === 'open' ? (
                <div className="text-center py-8 text-gray-500">
                  <Trophy className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="text-lg font-medium mb-2">Tournament Not Started</p>
                  <p>Leaderboard will be available once the tournament begins.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Top Performers</h3>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => toast({ title: "Feature Coming Soon", description: "Real-time leaderboard updates will be available in the next update" })}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Refresh Results
                    </Button>
                  </div>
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
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          No results recorded yet. Results will appear here as participants submit their catches.
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Tournament Settings
              </CardTitle>
              <CardDescription>Advanced tournament configuration and management</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button 
                      variant="outline" 
                      className="w-full justify-start" 
                      onClick={() => toast({ title: "Feature Coming Soon", description: "Notification system will be available in the next update" })}
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Send Participant Notifications
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full justify-start"
                      onClick={() => toast({ title: "Feature Coming Soon", description: "Export functionality will be available in the next update" })}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Export Participant List
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full justify-start"
                      onClick={() => toast({ title: "Feature Coming Soon", description: "Tournament duplication will be available in the next update" })}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Duplicate Tournament
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Tournament Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-medium">Current Status</Label>
                      <Badge variant={tournament?.status === 'open' ? 'default' : 'outline'}>
                        {tournament?.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-medium">Registration</Label>
                      <Badge variant={new Date() >= new Date(tournament?.registrationStartDate || '') && 
                                    new Date() <= new Date(tournament?.registrationEndDate || '') 
                                    ? 'default' : 'outline'}>
                        {new Date() >= new Date(tournament?.registrationStartDate || '') && 
                         new Date() <= new Date(tournament?.registrationEndDate || '') 
                         ? 'Open' : 'Closed'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-medium">Participants</Label>
                      <span className="text-sm font-medium">
                        {participants.length}{tournament?.maxParticipants && ` / ${tournament.maxParticipants}`}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base text-red-600">Danger Zone</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg bg-red-50">
                    <div>
                      <p className="font-medium text-red-800">Cancel Tournament</p>
                      <p className="text-sm text-red-600">This action cannot be undone and will notify all participants.</p>
                    </div>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => {/* TODO: Implement cancel tournament */}}
                    >
                      Cancel Tournament
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-4 border border-red-200 rounded-lg bg-red-50">
                    <div>
                      <p className="font-medium text-red-800">Delete Tournament</p>
                      <p className="text-sm text-red-600">Permanently delete this tournament and all associated data.</p>
                    </div>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => {/* TODO: Implement delete tournament */}}
                    >
                      Delete Tournament
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}