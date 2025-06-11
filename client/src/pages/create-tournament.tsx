import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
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

import { apiRequest, queryClient } from '@/lib/queryClient';
import { toast } from '@/hooks/use-toast';

const tournamentSchema = z.object({
  name: z.string().min(1, 'Tournament name is required'),
  description: z.string().optional(),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  registrationStartDate: z.string().min(1, 'Registration start date is required'),
  registrationEndDate: z.string().min(1, 'Registration end date is required'),
  location: z.string().optional(),
  maxParticipants: z.number().min(1).max(1000).optional(),
  entryFee: z.number().int('Entry fee must be a whole number').min(0).optional(),
  prizePool: z.number().int('Prize pool must be a whole number').min(0).optional(),
  rules: z.string().optional(),
  creekId: z.number().optional(),
  isPrivate: z.boolean().default(false),
  tournamentType: z.enum(['standard', 'team', 'special']).default('standard'),
  paymentMethods: z.array(z.object({
    type: z.enum(['bass_coins', 'credit_card', 'paypal', 'offline']),
    amount: z.number().optional(),
    paypalEmail: z.string().optional(),
    instructions: z.string().optional()
  })).default([]),
  communicationMethods: z.array(z.object({
    type: z.enum(['messenger', 'sms', 'in_app']),
    contactInfo: z.string().optional()
  })).default([]),
  requiresPayment: z.boolean().default(false)
});

type TournamentFormData = z.infer<typeof tournamentSchema>;

export default function CreateTournamentPage() {
  const [location, setLocation] = useLocation();
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);

  const form = useForm<TournamentFormData>({
    resolver: zodResolver(tournamentSchema),
    defaultValues: {
      name: '',
      description: '',
      location: '',
      maxParticipants: 100,
      entryFee: 0,
      prizePool: 0,
      rules: '',
      isPrivate: false,
      tournamentType: 'standard',
      paymentMethods: [],
      communicationMethods: [],
      requiresPayment: false,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      registrationStartDate: new Date().toISOString().split('T')[0],
      registrationEndDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    }
  });

  // Fetch creeks for location selection
  const { data: creeks = [] } = useQuery({
    queryKey: ['/api/creeks'],
  });

  const createTournamentMutation = useMutation({
    mutationFn: async (data: TournamentFormData) => {
      try {
        console.log('Submitting tournament data:', data);
        
        // Check if we have a token
        const token = localStorage.getItem('auth_token');
        console.log('Auth token available:', !!token);
        console.log('Token length:', token ? token.length : 0);
        
        console.log('Making API request...');
        const response = await fetch('/api/tournaments/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(data),
        });
        console.log('API request completed');
        console.log('Response status:', response.status);
        console.log('Response ok:', response.ok);
        
        if (!response.ok) {
          const errorData = await response.json();
          console.error('Tournament creation failed:', errorData);
          throw new Error(errorData.details || errorData.error || 'Failed to create tournament');
        }
        return response.json();
      } catch (error) {
        console.error('Exception during tournament creation:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      toast({
        title: 'Tournament Created',
        description: 'Your tournament has been created successfully!',
      });
      // Invalidate My Tournaments cache to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments/my-tournaments'] });
      setLocation(`/tournament/${data.tournament.id}`);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to create tournament. Please try again.',
        variant: 'destructive',
      });
    }
  });

  const onSubmit = (data: TournamentFormData) => {
    // Validate dates
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    const regStart = new Date(data.registrationStartDate);
    const regEnd = new Date(data.registrationEndDate);

    if (start >= end) {
      toast({
        title: 'Invalid Dates',
        description: 'Tournament start date must be before end date',
        variant: 'destructive',
      });
      return;
    }

    if (regStart >= regEnd) {
      toast({
        title: 'Invalid Dates',
        description: 'Registration start must be before registration end',
        variant: 'destructive',
      });
      return;
    }

    if (regEnd > start) {
      toast({
        title: 'Invalid Dates',
        description: 'Registration must end before tournament starts',
        variant: 'destructive',
      });
      return;
    }

    // Transform the data to match backend expectations
    const transformedData = {
      ...data,
      paymentMethods: data.paymentMethods,
      communicationMethods: data.communicationMethods
    };

    createTournamentMutation.mutate(transformedData);
  };



  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation('/tournaments')}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Tournaments
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Create Tournament</h1>
          <p className="text-muted-foreground">Set up your fishing tournament with entry fees and payment processing</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5" />
                  Basic Information
                </CardTitle>
                <CardDescription>
                  Essential tournament details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tournament Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Bass Masters Classic 2024" {...field} />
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
                          <SelectItem value="standard">Standard Individual</SelectItem>
                          <SelectItem value="team">Team Competition</SelectItem>
                          <SelectItem value="special">Special Event</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="maxParticipants"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Max Participants</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="100"
                            {...field}
                            onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="isPrivate"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Private Tournament</FormLabel>
                          <FormDescription>
                            Only invited users can see and join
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
                </div>
              </CardContent>
            </Card>

            {/* Location & Dates */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Location & Dates
                </CardTitle>
                <CardDescription>
                  When and where your tournament takes place
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Location</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Lake Hartwell, GA" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="creekId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Creek/Water Body</FormLabel>
                      <Select onValueChange={value => field.onChange(parseInt(value))}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a creek (optional)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {creeks.map((creek: any) => (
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

                <div className="grid grid-cols-1 gap-4">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tournament Start Date *</FormLabel>
                        <FormControl>
                          <Input 
                            type="datetime-local" 
                            {...field}
                          />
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
                        <FormLabel>Tournament End Date *</FormLabel>
                        <FormControl>
                          <Input 
                            type="datetime-local" 
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="registrationStartDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Registration Opens *</FormLabel>
                        <FormControl>
                          <Input 
                            type="datetime-local" 
                            {...field}
                          />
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
                        <FormLabel>Registration Closes *</FormLabel>
                        <FormControl>
                          <Input 
                            type="datetime-local" 
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payment & Prize Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5" />
                Payment & Prize Information
              </CardTitle>
              <CardDescription>
                Set entry fees and configure payment processing
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="entryFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Entry Fee ($)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="1"
                          placeholder="0"
                          {...field}
                          onChange={e => {
                            const value = parseInt(e.target.value) || 0;
                            field.onChange(value);
                            setShowPaymentOptions(value > 0);
                          }}
                        />
                      </FormControl>
                      <FormDescription>
                        Please use whole numbers only (e.g., 25 instead of 25.50). Set to 0 for free tournaments.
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
                          step="1"
                          placeholder="0"
                          {...field}
                          onChange={e => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormDescription>
                        Please use whole numbers only (e.g., 100 instead of 100.50). Total prize money available.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Separator />
              <div className="space-y-6">
                <div>
                  <h4 className="text-lg font-medium mb-2">Payment Methods</h4>
                  <p className="text-sm text-muted-foreground">
                    Select one or more payment options for participants (leave empty for free tournament)
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Bass Coins Payment */}
                  <Card className="p-4">
                    <div className="flex items-start space-x-3">
                      <Switch 
                        checked={form.watch('paymentMethods').some(p => p.type === 'bass_coins')}
                        onCheckedChange={(checked) => {
                          const current = form.watch('paymentMethods') || [];
                          if (checked) {
                            form.setValue('paymentMethods', [...current, { type: 'bass_coins', amount: 100 }]);
                          } else {
                            form.setValue('paymentMethods', current.filter(p => p.type !== 'bass_coins'));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <h5 className="font-medium">Bass Coins</h5>
                        <p className="text-sm text-muted-foreground mb-2">Virtual currency goes to creator's purse</p>
                        {form.watch('paymentMethods').some(p => p.type === 'bass_coins') && (
                          <Input
                            type="number"
                            placeholder="Amount"
                            value={form.watch('paymentMethods').find(p => p.type === 'bass_coins')?.amount || ''}
                            onChange={(e) => {
                              const current = form.watch('paymentMethods') || [];
                              const updated = current.map(p => 
                                p.type === 'bass_coins' ? { ...p, amount: parseInt(e.target.value) || 0 } : p
                              );
                              form.setValue('paymentMethods', updated);
                            }}
                            className="mt-2"
                          />
                        )}
                      </div>
                    </div>
                  </Card>

                  {/* Credit Card Payment */}
                  <Card className="p-4">
                    <div className="flex items-start space-x-3">
                      <Switch 
                        checked={form.watch('paymentMethods').some(p => p.type === 'credit_card')}
                        onCheckedChange={(checked) => {
                          const current = form.watch('paymentMethods') || [];
                          if (checked) {
                            form.setValue('paymentMethods', [...current, { type: 'credit_card' }]);
                          } else {
                            form.setValue('paymentMethods', current.filter(p => p.type !== 'credit_card'));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <h5 className="font-medium">Credit Card</h5>
                        <p className="text-sm text-muted-foreground">Platform processes with $1 fee</p>
                      </div>
                    </div>
                  </Card>

                  {/* PayPal Payment */}
                  <Card className="p-4">
                    <div className="flex items-start space-x-3">
                      <Switch 
                        checked={form.watch('paymentMethods').some(p => p.type === 'paypal')}
                        onCheckedChange={(checked) => {
                          const current = form.watch('paymentMethods') || [];
                          if (checked) {
                            form.setValue('paymentMethods', [...current, { type: 'paypal', paypalEmail: '' }]);
                          } else {
                            form.setValue('paymentMethods', current.filter(p => p.type !== 'paypal'));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <h5 className="font-medium">PayPal</h5>
                        <p className="text-sm text-muted-foreground mb-2">Creator provides PayPal email</p>
                        {form.watch('paymentMethods').some(p => p.type === 'paypal') && (
                          <Input
                            type="email"
                            placeholder="your-paypal@email.com"
                            value={form.watch('paymentMethods').find(p => p.type === 'paypal')?.paypalEmail || ''}
                            onChange={(e) => {
                              const current = form.watch('paymentMethods') || [];
                              const updated = current.map(p => 
                                p.type === 'paypal' ? { ...p, paypalEmail: e.target.value } : p
                              );
                              form.setValue('paymentMethods', updated);
                            }}
                            className="mt-2"
                          />
                        )}
                      </div>
                    </div>
                  </Card>

                  {/* Offline Payment */}
                  <Card className="p-4">
                    <div className="flex items-start space-x-3">
                      <Switch 
                        checked={form.watch('paymentMethods').some(p => p.type === 'offline')}
                        onCheckedChange={(checked) => {
                          const current = form.watch('paymentMethods') || [];
                          if (checked) {
                            form.setValue('paymentMethods', [...current, { type: 'offline', instructions: '' }]);
                          } else {
                            form.setValue('paymentMethods', current.filter(p => p.type !== 'offline'));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <h5 className="font-medium">Offline Payment</h5>
                        <p className="text-sm text-muted-foreground mb-2">Cash, check, or custom instructions</p>
                        {form.watch('paymentMethods').some(p => p.type === 'offline') && (
                          <Textarea
                            placeholder="Payment instructions (e.g., 'Pay cash at check-in')"
                            value={form.watch('paymentMethods').find(p => p.type === 'offline')?.instructions || ''}
                            onChange={(e) => {
                              const current = form.watch('paymentMethods') || [];
                              const updated = current.map(p => 
                                p.type === 'offline' ? { ...p, instructions: e.target.value } : p
                              );
                              form.setValue('paymentMethods', updated);
                            }}
                            className="mt-2"
                          />
                        )}
                      </div>
                    </div>
                  </Card>
                </div>
              </div>

              <Separator />
              <div className="space-y-6">
                <div>
                  <h4 className="text-lg font-medium mb-2">Communication Methods</h4>
                  <p className="text-sm text-muted-foreground">
                    Choose how participants can submit catches and communicate during the tournament
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Messenger */}
                  <Card className="p-4">
                    <div className="flex items-start space-x-3">
                      <Switch 
                        checked={form.watch('communicationMethods').some(c => c.type === 'messenger')}
                        onCheckedChange={(checked) => {
                          const current = form.watch('communicationMethods') || [];
                          if (checked) {
                            form.setValue('communicationMethods', [...current, { type: 'messenger', contactInfo: '' }]);
                          } else {
                            form.setValue('communicationMethods', current.filter(c => c.type !== 'messenger'));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <h5 className="font-medium">Messenger</h5>
                        <p className="text-sm text-muted-foreground mb-2">Facebook Messenger submissions</p>
                        {form.watch('communicationMethods').some(c => c.type === 'messenger') && (
                          <Input
                            placeholder="Your Facebook name"
                            value={form.watch('communicationMethods').find(c => c.type === 'messenger')?.contactInfo || ''}
                            onChange={(e) => {
                              const current = form.watch('communicationMethods') || [];
                              const updated = current.map(c => 
                                c.type === 'messenger' ? { ...c, contactInfo: e.target.value } : c
                              );
                              form.setValue('communicationMethods', updated);
                            }}
                            className="mt-2"
                          />
                        )}
                      </div>
                    </div>
                  </Card>

                  {/* SMS */}
                  <Card className="p-4">
                    <div className="flex items-start space-x-3">
                      <Switch 
                        checked={form.watch('communicationMethods').some(c => c.type === 'sms')}
                        onCheckedChange={(checked) => {
                          const current = form.watch('communicationMethods') || [];
                          if (checked) {
                            form.setValue('communicationMethods', [...current, { type: 'sms', contactInfo: '' }]);
                          } else {
                            form.setValue('communicationMethods', current.filter(c => c.type !== 'sms'));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <h5 className="font-medium">SMS</h5>
                        <p className="text-sm text-muted-foreground mb-2">Text message submissions</p>
                        {form.watch('communicationMethods').some(c => c.type === 'sms') && (
                          <Input
                            placeholder="Your phone number"
                            value={form.watch('communicationMethods').find(c => c.type === 'sms')?.contactInfo || ''}
                            onChange={(e) => {
                              const current = form.watch('communicationMethods') || [];
                              const updated = current.map(c => 
                                c.type === 'sms' ? { ...c, contactInfo: e.target.value } : c
                              );
                              form.setValue('communicationMethods', updated);
                            }}
                            className="mt-2"
                          />
                        )}
                      </div>
                    </div>
                  </Card>

                  {/* In-App Tools */}
                  <Card className="p-4">
                    <div className="flex items-start space-x-3">
                      <Switch 
                        checked={form.watch('communicationMethods').some(c => c.type === 'in_app')}
                        onCheckedChange={(checked) => {
                          const current = form.watch('communicationMethods') || [];
                          if (checked) {
                            form.setValue('communicationMethods', [...current, { type: 'in_app' }]);
                          } else {
                            form.setValue('communicationMethods', current.filter(c => c.type !== 'in_app'));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <h5 className="font-medium">In-App Tools</h5>
                        <p className="text-sm text-muted-foreground">Advanced photo submission with AI verification</p>
                        <Badge variant="secondary" className="mt-1">SUPER ADVANCED</Badge>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rules */}
          <Card>
            <CardHeader>
              <CardTitle>Tournament Rules</CardTitle>
              <CardDescription>
                Define the rules and regulations for your tournament
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="rules"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rules & Regulations</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Enter tournament rules, regulations, and any special requirements..."
                        className="min-h-[120px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormDescription>
                      Include fishing rules, safety requirements, catch limits, etc.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation('/tournaments')}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={createTournamentMutation.isPending}
              className="min-w-32"
            >
              {createTournamentMutation.isPending ? 'Creating...' : 'Create Tournament'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}