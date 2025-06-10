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

import { apiRequest } from '@/lib/query-client';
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
  entryFee: z.number().min(0).optional(),
  prizePool: z.number().min(0).optional(),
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
      const response = await apiRequest('POST', '/api/tournaments/create', data);
      if (!response.ok) {
        throw new Error('Failed to create tournament');
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Tournament Created',
        description: 'Your tournament has been created successfully!',
      });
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

    createTournamentMutation.mutate(data);
  };

  const watchEntryFee = form.watch('entryFee');
  const watchPaymentMethod = form.watch('paymentMethod');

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
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          onChange={e => {
                            const value = parseFloat(e.target.value) || 0;
                            field.onChange(value);
                            setShowPaymentOptions(value > 0);
                          }}
                        />
                      </FormControl>
                      <FormDescription>
                        Set to 0 for free tournaments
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
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormDescription>
                        Total prize money available
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {(watchEntryFee && watchEntryFee > 0) && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-lg font-medium mb-2">Payment Processing</h4>
                      <p className="text-sm text-muted-foreground">
                        Choose how participants will pay their entry fees
                      </p>
                    </div>

                    <FormField
                      control={form.control}
                      name="paymentMethod"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Method</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select payment method" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="none">No Online Payment (Manual)</SelectItem>
                              <SelectItem value="stripe">Credit Card (Stripe)</SelectItem>
                              <SelectItem value="paypal">PayPal</SelectItem>
                              <SelectItem value="both">Credit Card & PayPal</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            {watchPaymentMethod === 'none' && 'Participants pay manually (cash, check, etc.)'}
                            {watchPaymentMethod === 'stripe' && 'Secure credit card processing via Stripe'}
                            {watchPaymentMethod === 'paypal' && 'PayPal payment processing'}
                            {watchPaymentMethod === 'both' && 'Both credit card and PayPal options'}
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {watchPaymentMethod === 'none' && (
                      <FormField
                        control={form.control}
                        name="paymentInstructions"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Payment Instructions</FormLabel>
                            <FormControl>
                              <Textarea 
                                placeholder="Provide instructions for manual payment (e.g., 'Pay at registration desk', 'Send check to...', etc.)"
                                {...field} 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {(watchPaymentMethod === 'stripe' || watchPaymentMethod === 'both') && (
                      <div className="p-4 bg-blue-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <CreditCard className="h-4 w-4 text-blue-600" />
                          <span className="font-medium text-blue-900">Stripe Integration</span>
                        </div>
                        <p className="text-sm text-blue-800">
                          Secure credit card processing will be automatically set up for your tournament.
                          Processing fees: 2.9% + 30¢ per transaction.
                        </p>
                      </div>
                    )}

                    {(watchPaymentMethod === 'paypal' || watchPaymentMethod === 'both') && (
                      <div className="p-4 bg-yellow-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-medium text-yellow-900">PayPal Integration</span>
                        </div>
                        <p className="text-sm text-yellow-800">
                          PayPal payment buttons will be automatically generated for your tournament.
                          Processing fees: 3.49% + fixed fee per transaction.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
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