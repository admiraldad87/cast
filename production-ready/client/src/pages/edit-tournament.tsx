import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useLocation, useParams } from 'wouter';
import { format } from 'date-fns';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, DollarSign, CreditCard, MapPin, Users, Calendar, Trophy } from 'lucide-react';

import { queryClient } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';

const tournamentSchema = z.object({
  name: z.string().min(1, 'Tournament name is required'),
  description: z.string().optional(),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  registrationStartDate: z.string().min(1, 'Registration start date is required'),
  registrationEndDate: z.string().min(1, 'Registration end date is required'),
  location: z.string().optional(),
  maxParticipants: z.number().min(1, 'Must allow at least 1 participant'),
  entryFee: z.number().int('Entry fee must be a whole number').min(0, 'Entry fee cannot be negative'),
  prizePool: z.number().int('Prize pool must be a whole number').min(0, 'Prize pool cannot be negative'),
  rules: z.string().optional(),
  creekId: z.number().min(1, 'Please select a creek'),
  isPrivate: z.boolean(),
  tournamentType: z.enum(['standard', 'team', 'special']),
  paymentMethods: z.array(z.object({
    type: z.enum(['bass_coins', 'credit_card', 'paypal', 'offline']),
    details: z.record(z.any()).optional()
  })),
  communicationMethods: z.array(z.enum(['messenger', 'sms', 'in_app'])),
  requiresPayment: z.boolean()
});

type TournamentFormData = z.infer<typeof tournamentSchema>;

export default function EditTournamentPage() {
  const params = useParams();
  const tournamentId = params.id;
  const [, setLocation] = useLocation();
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<string[]>([]);
  const [selectedCommunicationMethods, setSelectedCommunicationMethods] = useState<string[]>([]);
  const [bassCoinsAmount, setBassCoinsAmount] = useState<number>(0);
  const [paypalLink, setPaypalLink] = useState<string>('');

  // Fetch tournament data
  const {
    data: tournament,
    isLoading: isLoadingTournament,
    error: tournamentError
  } = useQuery({
    queryKey: [`/api/tournaments/${tournamentId}`],
    queryFn: async () => {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/tournaments/${tournamentId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch tournament');
      return response.json();
    },
    enabled: !!tournamentId
  });

  // Fetch creeks
  const {
    data: creeks = [],
    isLoading: isLoadingCreeks,
    error: creeksError
  } = useQuery({
    queryKey: ['/api/creeks'],
    queryFn: async () => {
      const response = await fetch('/api/creeks');
      if (!response.ok) throw new Error('Failed to fetch creeks');
      return response.json();
    }
  });

  const form = useForm<TournamentFormData>({
    resolver: zodResolver(tournamentSchema),
    defaultValues: {
      name: '',
      description: '',
      startDate: '',
      endDate: '',
      registrationStartDate: '',
      registrationEndDate: '',
      location: '',
      maxParticipants: 100,
      entryFee: 0,
      prizePool: 0,
      rules: '',
      creekId: 0,
      isPrivate: false,
      tournamentType: 'standard',
      paymentMethods: [],
      communicationMethods: [],
      requiresPayment: false
    },
  });

  // Update form when tournament data loads
  useEffect(() => {
    if (tournament) {
      const formatDateForInput = (dateString: string) => {
        const date = new Date(dateString);
        return date.toISOString().slice(0, 16);
      };

      form.reset({
        name: tournament.name || '',
        description: tournament.description || '',
        startDate: formatDateForInput(tournament.startDate),
        endDate: formatDateForInput(tournament.endDate),
        registrationStartDate: formatDateForInput(tournament.registrationStartDate),
        registrationEndDate: formatDateForInput(tournament.registrationEndDate),
        location: tournament.location || '',
        maxParticipants: tournament.maxParticipants || 100,
        entryFee: tournament.entryFee || 0,
        prizePool: tournament.prizePool || 0,
        rules: tournament.rules || '',
        creekId: tournament.creekId || 0,
        isPrivate: tournament.isPrivate || false,
        tournamentType: tournament.tournamentType || 'standard',
        paymentMethods: tournament.paymentMethods || [],
        communicationMethods: tournament.communicationMethods || [],
        requiresPayment: tournament.requiresPayment || false
      });

      setSelectedPaymentMethods(tournament.paymentMethods?.map((pm: any) => pm.type) || []);
      setSelectedCommunicationMethods(tournament.communicationMethods || []);
      
      // Initialize Bass Coins amount and PayPal link from existing payment methods
      const bassCoinsMethod = tournament.paymentMethods?.find((pm: any) => pm.type === 'bass_coins');
      const paypalMethod = tournament.paymentMethods?.find((pm: any) => pm.type === 'paypal');
      setBassCoinsAmount(bassCoinsMethod?.details?.amount || 0);
      setPaypalLink(paypalMethod?.details?.paypalLink || '');
    }
  }, [tournament, form]);

  const updateTournamentMutation = useMutation({
    mutationFn: async (data: TournamentFormData) => {
      try {
        const token = localStorage.getItem('auth_token');
        
        const response = await fetch(`/api/tournaments/${tournamentId}/update`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(data),
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.details || errorData.error || 'Failed to update tournament');
        }
        return response.json();
      } catch (error) {
        console.error('Exception during tournament update:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      toast({
        title: 'Tournament Updated',
        description: 'Your tournament has been updated successfully!',
      });
      // Invalidate relevant caches
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments/my-tournaments'] });
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${tournamentId}`] });
      setLocation(`/tournaments/${tournamentId}`);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to update tournament. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: TournamentFormData) => {
    console.log('Form submission data:', {
      raw: data,
      paymentMethods: data.paymentMethods,
      communicationMethods: data.communicationMethods,
      entryFee: data.entryFee,
      prizePool: data.prizePool
    });
    updateTournamentMutation.mutate(data);
  };

  const handlePaymentMethodChange = (method: string, checked: boolean) => {
    const updatedMethods = checked
      ? [...selectedPaymentMethods, method]
      : selectedPaymentMethods.filter(m => m !== method);
    
    setSelectedPaymentMethods(updatedMethods);
    updatePaymentMethodsForm(updatedMethods);
  };

  const updatePaymentMethodsForm = (methods: string[]) => {
    const paymentMethods = methods.map(type => {
      const details: Record<string, any> = {};
      
      if (type === 'bass_coins' && bassCoinsAmount > 0) {
        details.amount = bassCoinsAmount;
      }
      if (type === 'paypal' && paypalLink) {
        details.paypalLink = paypalLink;
      }
      
      return { 
        type: type as 'bass_coins' | 'credit_card' | 'paypal' | 'offline',
        details 
      };
    });
    
    form.setValue('paymentMethods', paymentMethods);
    form.setValue('requiresPayment', paymentMethods.length > 0);
  };

  const handleCommunicationMethodChange = (method: string, checked: boolean) => {
    const validMethod = method as 'messenger' | 'sms' | 'in_app';
    const updatedMethods = checked
      ? [...selectedCommunicationMethods, validMethod]
      : selectedCommunicationMethods.filter(m => m !== validMethod);
    
    setSelectedCommunicationMethods(updatedMethods);
    form.setValue('communicationMethods', updatedMethods as ('messenger' | 'sms' | 'in_app')[]);
  };

  if (isLoadingTournament || isLoadingCreeks) {
    return (
      <div className="container mx-auto py-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (tournamentError || creeksError) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center py-12">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading tournament</h3>
          <p className="text-gray-500">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-8">
        <Button
          variant="ghost"
          onClick={() => setLocation(`/tournaments/${tournamentId}`)}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Tournament
        </Button>
        
        <h1 className="text-4xl font-bold mb-2">Edit Tournament</h1>
        <p className="text-gray-600 text-lg">
          Update your tournament details and settings
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5" />
                Basic Information
              </CardTitle>
              <CardDescription>
                Update the core details of your tournament
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tournament Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter tournament name" {...field} />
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
                      <Textarea
                        placeholder="Describe your tournament..."
                        className="min-h-[100px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="tournamentType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tournament Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select tournament type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="standard">Standard Competition</SelectItem>
                          <SelectItem value="team">Team Competition</SelectItem>
                          <SelectItem value="special">Special Event</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="creekId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Creek Location</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a creek" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(creeks as any[]).map((creek) => (
                            <SelectItem key={creek.id} value={creek.id.toString()}>
                              {creek.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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
                    <FormLabel>Additional Location Details</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Boat launch at Miller Park" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Tournament Schedule
              </CardTitle>
              <CardDescription>
                Set the dates and times for your tournament
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="registrationStartDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Registration Opens</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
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
                      <FormLabel>Registration Closes</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tournament Start</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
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
                      <FormLabel>Tournament End</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Participants & Fees
              </CardTitle>
              <CardDescription>
                Configure participant limits and financial details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="maxParticipants"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Participants</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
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
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormDescription>
                        Please use whole numbers only (e.g., 25 instead of 25.50)
                      </FormDescription>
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
                        <Input
                          type="number"
                          min="0"
                          step="1"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormDescription>
                        Please use whole numbers only (e.g., 100 instead of 100.50)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="isPrivate"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Private Tournament</FormLabel>
                      <FormDescription>
                        Only invited participants can join this tournament
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Payment Methods
              </CardTitle>
              <CardDescription>
                Choose how participants can pay for entry fees
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="bass_coins"
                      checked={selectedPaymentMethods.includes('bass_coins')}
                      onChange={(e) => handlePaymentMethodChange('bass_coins', e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    <label htmlFor="bass_coins" className="text-sm font-medium">
                      BASS Coins
                    </label>
                    <Badge variant="secondary">Platform Currency</Badge>
                  </div>
                  {selectedPaymentMethods.includes('bass_coins') && (
                    <div className="ml-6 space-y-2">
                      <label htmlFor="bass_coins_amount" className="text-sm text-muted-foreground">
                        BASS Coins Amount
                      </label>
                      <Input
                        id="bass_coins_amount"
                        type="number"
                        min="1"
                        step="1"
                        placeholder="e.g., 50"
                        className="w-32"
                        value={bassCoinsAmount}
                        onChange={(e) => {
                          const amount = parseInt(e.target.value) || 0;
                          setBassCoinsAmount(amount);
                          updatePaymentMethodsForm(selectedPaymentMethods);
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="credit_card"
                    checked={selectedPaymentMethods.includes('credit_card')}
                    onChange={(e) => handlePaymentMethodChange('credit_card', e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor="credit_card" className="text-sm font-medium">
                    Credit Card
                  </label>
                  <Badge variant="secondary">$1 Platform Fee</Badge>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="paypal"
                      checked={selectedPaymentMethods.includes('paypal')}
                      onChange={(e) => handlePaymentMethodChange('paypal', e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    <label htmlFor="paypal" className="text-sm font-medium">
                      PayPal
                    </label>
                    <Badge variant="secondary">Direct Payment</Badge>
                  </div>
                  {selectedPaymentMethods.includes('paypal') && (
                    <div className="ml-6 space-y-2">
                      <label htmlFor="paypal_link" className="text-sm text-muted-foreground">
                        PayPal Button Link
                      </label>
                      <Input
                        id="paypal_link"
                        type="url"
                        placeholder="https://paypal.me/yourname"
                        value={paypalLink}
                        onChange={(e) => {
                          setPaypalLink(e.target.value);
                          updatePaymentMethodsForm(selectedPaymentMethods);
                        }}
                      />
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="offline"
                    checked={selectedPaymentMethods.includes('offline')}
                    onChange={(e) => handlePaymentMethodChange('offline', e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor="offline" className="text-sm font-medium">
                    Offline Payment
                  </label>
                  <Badge variant="secondary">Manual Process</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Communication Methods</CardTitle>
              <CardDescription>
                Choose how you'll communicate with participants
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="messenger"
                    checked={selectedCommunicationMethods.includes('messenger')}
                    onChange={(e) => handleCommunicationMethodChange('messenger', e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor="messenger" className="text-sm font-medium">
                    Messenger
                  </label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="sms"
                    checked={selectedCommunicationMethods.includes('sms')}
                    onChange={(e) => handleCommunicationMethodChange('sms', e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor="sms" className="text-sm font-medium">
                    SMS
                  </label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="in_app"
                    checked={selectedCommunicationMethods.includes('in_app')}
                    onChange={(e) => handleCommunicationMethodChange('in_app', e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <label htmlFor="in_app" className="text-sm font-medium">
                    In-App Tools
                  </label>
                  <Badge variant="secondary">SUPER ADVANCED</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rules & Additional Information</CardTitle>
              <CardDescription>
                Provide detailed rules and any additional information for participants
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="rules"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tournament Rules</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter tournament rules and regulations..."
                        className="min-h-[150px]"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Include important rules, regulations, and guidelines for participants
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation(`/tournaments/${tournamentId}`)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateTournamentMutation.isPending}
              className="min-w-[120px]"
            >
              {updateTournamentMutation.isPending ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Updating...
                </div>
              ) : (
                'Update Tournament'
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}