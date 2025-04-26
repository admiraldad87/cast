import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Link } from 'wouter';
import { ChevronLeft, Loader2, Bell, Mail, MessageSquare, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';

// Define form validation schema
const notificationPreferencesSchema = z.object({
  // Email notification preferences
  emailNotificationsEnabled: z.boolean().default(true),
  emailCreekUpdates: z.boolean().default(true),
  emailFavoriteCreekUpdates: z.boolean().default(true),
  emailSystemAnnouncements: z.boolean().default(true),
  
  // SMS notification preferences
  smsNotificationsEnabled: z.boolean().default(false),
  smsCreekUpdates: z.boolean().default(false),
  smsFavoriteCreekUpdates: z.boolean().default(false),
  smsSystemAnnouncements: z.boolean().default(false),
  
  // In-app notification preferences
  inAppNotificationsEnabled: z.boolean().default(true),
  inAppCreekUpdates: z.boolean().default(true),
  inAppFavoriteCreekUpdates: z.boolean().default(true),
  inAppSystemAnnouncements: z.boolean().default(true),
  
  // Creek alert thresholds
  flowRateAlertThreshold: z.number().optional().nullable(),
  depthAlertThreshold: z.number().optional().nullable(),
  
  // Update frequency settings
  alertFrequency: z.enum(['immediate', 'hourly', 'daily']).default('immediate'),
  alertQuietHoursStart: z.string().optional().nullable(),
  alertQuietHoursEnd: z.string().optional().nullable(),
});

type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;

export default function NotificationPreferencesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('general');

  // Query to get notification preferences
  const { data: preferences, isLoading, error } = useQuery<NotificationPreferences>({
    queryKey: ['/api/notifications/preferences'],
    queryFn: async () => {
      const res = await fetch('/api/notifications/preferences');
      if (!res.ok) {
        if (res.status === 401) {
          throw new Error('You need to be logged in to view notification preferences');
        }
        throw new Error('Failed to load notification preferences');
      }
      return res.json();
    },
  });

  // Form setup
  const form = useForm<NotificationPreferences>({
    resolver: zodResolver(notificationPreferencesSchema),
    defaultValues: preferences || {
      emailNotificationsEnabled: true,
      emailCreekUpdates: true,
      emailFavoriteCreekUpdates: true,
      emailSystemAnnouncements: true,
      smsNotificationsEnabled: false,
      smsCreekUpdates: false,
      smsFavoriteCreekUpdates: false,
      smsSystemAnnouncements: false,
      inAppNotificationsEnabled: true,
      inAppCreekUpdates: true,
      inAppFavoriteCreekUpdates: true,
      inAppSystemAnnouncements: true,
      alertFrequency: 'immediate',
    },
  });

  // Update form values when preferences data is loaded
  React.useEffect(() => {
    if (preferences) {
      Object.entries(preferences).forEach(([key, value]) => {
        form.setValue(key as keyof NotificationPreferences, value);
      });
    }
  }, [preferences, form]);

  // Mutation to update notification preferences
  const updatePreferencesMutation = useMutation({
    mutationFn: async (data: NotificationPreferences) => {
      const res = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        throw new Error('Failed to update notification preferences');
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications/preferences'] });
      toast({
        title: 'Success',
        description: 'Notification preferences updated successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update preferences',
        variant: 'destructive',
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: NotificationPreferences) => {
    updatePreferencesMutation.mutate(data);
  };

  // Watch for master toggle changes to update child preferences
  const emailEnabled = form.watch('emailNotificationsEnabled');
  const smsEnabled = form.watch('smsNotificationsEnabled');
  const inAppEnabled = form.watch('inAppNotificationsEnabled');

  return (
    <div className="container max-w-4xl mx-auto p-4 pt-20 pb-24">
      <div className="flex items-center mb-6">
        <Link href="/notifications">
          <Button variant="ghost" size="icon" className="mr-2">
            <ChevronLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">Notification Preferences</h1>
      </div>

      {error ? (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            {error instanceof Error ? error.message : 'Failed to load notification preferences'}
          </AlertDescription>
        </Alert>
      ) : isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid grid-cols-3 mb-6">
                <TabsTrigger value="general">General</TabsTrigger>
                <TabsTrigger value="channels">Channels</TabsTrigger>
                <TabsTrigger value="alerts">Alert Settings</TabsTrigger>
              </TabsList>

              {/* General Tab */}
              <TabsContent value="general" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>General Notification Settings</CardTitle>
                    <CardDescription>
                      Configure your general notification preferences
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="alertFrequency"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Update Frequency</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select frequency" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="immediate">Immediate</SelectItem>
                              <SelectItem value="hourly">Hourly Digest</SelectItem>
                              <SelectItem value="daily">Daily Digest</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            How often you want to receive notifications about creek updates
                          </FormDescription>
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="alertQuietHoursStart"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quiet Hours Start</FormLabel>
                            <FormControl>
                              <Input
                                type="time"
                                {...field}
                                value={field.value || ''}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormDescription>
                              Start of quiet hours (no notifications)
                            </FormDescription>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="alertQuietHoursEnd"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quiet Hours End</FormLabel>
                            <FormControl>
                              <Input
                                type="time"
                                {...field}
                                value={field.value || ''}
                                onChange={(e) => field.onChange(e.target.value)}
                              />
                            </FormControl>
                            <FormDescription>
                              End of quiet hours (resume notifications)
                            </FormDescription>
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Channels Tab */}
              <TabsContent value="channels" className="space-y-6">
                {/* Email Notifications */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Mail className="h-5 w-5 text-primary" />
                        <CardTitle>Email Notifications</CardTitle>
                      </div>
                      <FormField
                        control={form.control}
                        name="emailNotificationsEnabled"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={(checked) => {
                                  field.onChange(checked);
                                  // If master toggle is turned off, disable all email notifications
                                  if (!checked) {
                                    form.setValue('emailCreekUpdates', false);
                                    form.setValue('emailFavoriteCreekUpdates', false);
                                    form.setValue('emailSystemAnnouncements', false);
                                  }
                                }}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    <CardDescription>Configure email notification preferences</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="emailCreekUpdates"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Creek Updates</FormLabel>
                            <FormDescription>
                              Receive email notifications for all creek updates
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value && emailEnabled}
                              onCheckedChange={field.onChange}
                              disabled={!emailEnabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="emailFavoriteCreekUpdates"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Favorite Creek Updates</FormLabel>
                            <FormDescription>
                              Receive email notifications only for favorite creeks
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value && emailEnabled}
                              onCheckedChange={field.onChange}
                              disabled={!emailEnabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="emailSystemAnnouncements"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>System Announcements</FormLabel>
                            <FormDescription>
                              Receive email notifications for system-wide announcements
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value && emailEnabled}
                              onCheckedChange={field.onChange}
                              disabled={!emailEnabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                {/* SMS Notifications */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-primary" />
                        <CardTitle>SMS Notifications</CardTitle>
                      </div>
                      <FormField
                        control={form.control}
                        name="smsNotificationsEnabled"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={(checked) => {
                                  field.onChange(checked);
                                  // If master toggle is turned off, disable all SMS notifications
                                  if (!checked) {
                                    form.setValue('smsCreekUpdates', false);
                                    form.setValue('smsFavoriteCreekUpdates', false);
                                    form.setValue('smsSystemAnnouncements', false);
                                  }
                                }}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    <CardDescription>Configure SMS notification preferences</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="smsCreekUpdates"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Creek Updates</FormLabel>
                            <FormDescription>
                              Receive SMS notifications for all creek updates
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value && smsEnabled}
                              onCheckedChange={field.onChange}
                              disabled={!smsEnabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="smsFavoriteCreekUpdates"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Favorite Creek Updates</FormLabel>
                            <FormDescription>
                              Receive SMS notifications only for favorite creeks
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value && smsEnabled}
                              onCheckedChange={field.onChange}
                              disabled={!smsEnabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="smsSystemAnnouncements"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>System Announcements</FormLabel>
                            <FormDescription>
                              Receive SMS notifications for system-wide announcements
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value && smsEnabled}
                              onCheckedChange={field.onChange}
                              disabled={!smsEnabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                {/* In-App Notifications */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="h-5 w-5 text-primary" />
                        <CardTitle>In-App Notifications</CardTitle>
                      </div>
                      <FormField
                        control={form.control}
                        name="inAppNotificationsEnabled"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={(checked) => {
                                  field.onChange(checked);
                                  // If master toggle is turned off, disable all in-app notifications
                                  if (!checked) {
                                    form.setValue('inAppCreekUpdates', false);
                                    form.setValue('inAppFavoriteCreekUpdates', false);
                                    form.setValue('inAppSystemAnnouncements', false);
                                  }
                                }}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                    <CardDescription>Configure in-app notification preferences</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="inAppCreekUpdates"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Creek Updates</FormLabel>
                            <FormDescription>
                              Receive in-app notifications for all creek updates
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value && inAppEnabled}
                              onCheckedChange={field.onChange}
                              disabled={!inAppEnabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="inAppFavoriteCreekUpdates"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Favorite Creek Updates</FormLabel>
                            <FormDescription>
                              Receive in-app notifications only for favorite creeks
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value && inAppEnabled}
                              onCheckedChange={field.onChange}
                              disabled={!inAppEnabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="inAppSystemAnnouncements"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>System Announcements</FormLabel>
                            <FormDescription>
                              Receive in-app notifications for system-wide announcements
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value && inAppEnabled}
                              onCheckedChange={field.onChange}
                              disabled={!inAppEnabled}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Alerts Tab */}
              <TabsContent value="alerts" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Alert Thresholds</CardTitle>
                    <CardDescription>
                      Set custom thresholds for creek alerts
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="flowRateAlertThreshold"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Flow Rate Threshold (cubic feet per second)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="e.g. 100"
                              step="0.1"
                              {...field}
                              value={field.value || ''}
                              onChange={(e) => {
                                const value = e.target.value ? parseFloat(e.target.value) : null;
                                field.onChange(value);
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Receive alerts when flow rate exceeds this threshold
                          </FormDescription>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="depthAlertThreshold"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Depth Threshold (feet)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="e.g. 5"
                              step="0.1"
                              {...field}
                              value={field.value || ''}
                              onChange={(e) => {
                                const value = e.target.value ? parseFloat(e.target.value) : null;
                                field.onChange(value);
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Receive alerts when water depth exceeds this threshold
                          </FormDescription>
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
            
            <div className="flex justify-end">
              <Button 
                type="submit" 
                disabled={updatePreferencesMutation.isPending}
                className="w-full md:w-auto"
              >
                {updatePreferencesMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Preferences
              </Button>
            </div>
          </form>
        </Form>
      )}
    </div>
  );
}