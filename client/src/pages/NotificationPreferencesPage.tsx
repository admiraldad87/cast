import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Separator } from '@/components/ui/separator';
import { SettingsIcon, BellIcon, MailIcon, PhoneIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface NotificationPreference {
  userId: number;
  emailNotificationsEnabled: boolean;
  emailCreekUpdates: boolean;
  emailFavoriteCreekUpdates: boolean;
  emailSystemAnnouncements: boolean;
  smsNotificationsEnabled: boolean;
  smsCreekUpdates: boolean;
  smsFavoriteCreekUpdates: boolean;
  smsSystemAnnouncements: boolean;
  inAppNotificationsEnabled: boolean;
  inAppCreekUpdates: boolean;
  inAppFavoriteCreekUpdates: boolean;
  inAppSystemAnnouncements: boolean;
}

export default function NotificationPreferencesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [phoneVerified, setPhoneVerified] = useState<boolean>(false);
  const [phoneNumber, setPhoneNumber] = useState<string>('');

  // Fetch notification preferences
  const { data: preferences, isLoading, error } = useQuery({
    queryKey: ['/api/notifications/preferences'],
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Fetch user profile including phone verification status
  const { data: userProfile } = useQuery({
    queryKey: ['/api/user/profile'],
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Update notification preferences
  const updatePreferences = useMutation({
    mutationFn: (updatedPreferences: NotificationPreference) => {
      return apiRequest('/api/notifications/preferences', {
        method: 'PUT',
        data: updatedPreferences,
      });
    },
    onSuccess: () => {
      toast({
        title: 'Preferences Updated',
        description: 'Your notification preferences have been saved.',
      });
      queryClient.invalidateQueries({
        queryKey: ['/api/notifications/preferences'],
      });
    },
    onError: (error) => {
      toast({
        title: 'Update Failed',
        description: 'Failed to update notification preferences. Please try again.',
        variant: 'destructive',
      });
      console.error('Failed to update preferences:', error);
    },
  });

  // Set local state from fetched data
  const [formState, setFormState] = useState<NotificationPreference | null>(null);

  // Default preferences if none exist yet
  const defaultPreferences: NotificationPreference = {
    userId: 0, // Will be set by the server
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
    inAppSystemAnnouncements: true
  };

  useEffect(() => {
    if (preferences) {
      setFormState(preferences);
    } else if (!isLoading && !error) {
      // Use default preferences if none returned from the server
      setFormState(defaultPreferences);
    }
  }, [preferences, isLoading, error]);

  useEffect(() => {
    if (userProfile) {
      setPhoneVerified(userProfile?.phoneVerified || false);
      setPhoneNumber(userProfile?.phoneNumber || '');
      console.log('User profile loaded:', userProfile);
    }
  }, [userProfile]);

  const handleToggle = (field: keyof NotificationPreference) => {
    if (!formState) return;
    
    const newState = {
      ...formState,
      [field]: !formState[field],
    };
    
    // If a main channel is disabled, disable all subchannel preferences
    if (field === 'emailNotificationsEnabled' && !newState.emailNotificationsEnabled) {
      newState.emailCreekUpdates = false;
      newState.emailFavoriteCreekUpdates = false;
      newState.emailSystemAnnouncements = false;
    } else if (field === 'smsNotificationsEnabled' && !newState.smsNotificationsEnabled) {
      newState.smsCreekUpdates = false;
      newState.smsFavoriteCreekUpdates = false;
      newState.smsSystemAnnouncements = false;
    } else if (field === 'inAppNotificationsEnabled' && !newState.inAppNotificationsEnabled) {
      newState.inAppCreekUpdates = false;
      newState.inAppFavoriteCreekUpdates = false;
      newState.inAppSystemAnnouncements = false;
    }
    
    setFormState(newState);
  };

  const handleSave = () => {
    if (!formState) return;
    updatePreferences.mutate(formState);
  };

  if (isLoading || !formState) {
    return (
      <div className="container mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Notification Preferences</h1>
        <Card>
          <CardHeader>
            <CardTitle>Loading...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-4">
        <h1 className="text-2xl font-bold mb-4">Notification Preferences</h1>
        <Card className="bg-red-50">
          <CardHeader>
            <CardTitle>Error Loading Preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <p>There was an error loading your notification preferences. Please try refreshing the page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Notification Preferences</h1>
        <Button 
          onClick={handleSave} 
          disabled={updatePreferences.isPending}
        >
          {updatePreferences.isPending ? 'Saving...' : 'Save Changes'}
        </Button>
      </div>

      <Tabs defaultValue="all">
        <TabsList className="mb-4">
          <TabsTrigger value="all" className="flex items-center gap-2">
            <SettingsIcon className="h-4 w-4" />
            All Channels
          </TabsTrigger>
          <TabsTrigger value="inapp" className="flex items-center gap-2">
            <BellIcon className="h-4 w-4" />
            In-App
          </TabsTrigger>
          <TabsTrigger value="email" className="flex items-center gap-2">
            <MailIcon className="h-4 w-4" />
            Email
          </TabsTrigger>
          <TabsTrigger value="sms" className="flex items-center gap-2">
            <PhoneIcon className="h-4 w-4" />
            SMS
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <div className="grid md:grid-cols-3 gap-4">
            {/* In-App Notifications Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BellIcon className="h-5 w-5" />
                  In-App Notifications
                </CardTitle>
                <CardDescription>
                  Control notifications that appear in the app
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="inAppNotificationsEnabled">
                      Enable In-App Notifications
                    </Label>
                    <Switch
                      id="inAppNotificationsEnabled"
                      checked={formState.inAppNotificationsEnabled}
                      onCheckedChange={() => handleToggle('inAppNotificationsEnabled')}
                    />
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label 
                        htmlFor="inAppCreekUpdates"
                        className={!formState.inAppNotificationsEnabled ? "text-muted-foreground" : ""}
                      >
                        Creek Updates
                      </Label>
                      <Switch
                        id="inAppCreekUpdates"
                        checked={formState.inAppCreekUpdates}
                        onCheckedChange={() => handleToggle('inAppCreekUpdates')}
                        disabled={!formState.inAppNotificationsEnabled}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label 
                        htmlFor="inAppFavoriteCreekUpdates"
                        className={!formState.inAppNotificationsEnabled ? "text-muted-foreground" : ""}
                      >
                        Favorite Creek Updates
                      </Label>
                      <Switch
                        id="inAppFavoriteCreekUpdates"
                        checked={formState.inAppFavoriteCreekUpdates}
                        onCheckedChange={() => handleToggle('inAppFavoriteCreekUpdates')}
                        disabled={!formState.inAppNotificationsEnabled}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label 
                        htmlFor="inAppSystemAnnouncements"
                        className={!formState.inAppNotificationsEnabled ? "text-muted-foreground" : ""}
                      >
                        System Announcements
                      </Label>
                      <Switch
                        id="inAppSystemAnnouncements"
                        checked={formState.inAppSystemAnnouncements}
                        onCheckedChange={() => handleToggle('inAppSystemAnnouncements')}
                        disabled={!formState.inAppNotificationsEnabled}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Email Notifications Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MailIcon className="h-5 w-5" />
                  Email Notifications
                </CardTitle>
                <CardDescription>
                  Control notifications sent to your email
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="emailNotificationsEnabled">
                      Enable Email Notifications
                    </Label>
                    <Switch
                      id="emailNotificationsEnabled"
                      checked={formState.emailNotificationsEnabled}
                      onCheckedChange={() => handleToggle('emailNotificationsEnabled')}
                    />
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label 
                        htmlFor="emailCreekUpdates"
                        className={!formState.emailNotificationsEnabled ? "text-muted-foreground" : ""}
                      >
                        Creek Updates
                      </Label>
                      <Switch
                        id="emailCreekUpdates"
                        checked={formState.emailCreekUpdates}
                        onCheckedChange={() => handleToggle('emailCreekUpdates')}
                        disabled={!formState.emailNotificationsEnabled}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label 
                        htmlFor="emailFavoriteCreekUpdates"
                        className={!formState.emailNotificationsEnabled ? "text-muted-foreground" : ""}
                      >
                        Favorite Creek Updates
                      </Label>
                      <Switch
                        id="emailFavoriteCreekUpdates"
                        checked={formState.emailFavoriteCreekUpdates}
                        onCheckedChange={() => handleToggle('emailFavoriteCreekUpdates')}
                        disabled={!formState.emailNotificationsEnabled}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label 
                        htmlFor="emailSystemAnnouncements"
                        className={!formState.emailNotificationsEnabled ? "text-muted-foreground" : ""}
                      >
                        System Announcements
                      </Label>
                      <Switch
                        id="emailSystemAnnouncements"
                        checked={formState.emailSystemAnnouncements}
                        onCheckedChange={() => handleToggle('emailSystemAnnouncements')}
                        disabled={!formState.emailNotificationsEnabled}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* SMS Notifications Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PhoneIcon className="h-5 w-5" />
                  SMS Notifications
                </CardTitle>
                <CardDescription>
                  Control notifications sent to your phone
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="smsNotificationsEnabled">
                        Enable SMS Notifications
                      </Label>
                      {!phoneVerified && (
                        <p className="text-xs text-muted-foreground">
                          Please verify your phone number in profile settings
                        </p>
                      )}
                    </div>
                    <Switch
                      id="smsNotificationsEnabled"
                      checked={formState.smsNotificationsEnabled}
                      onCheckedChange={() => handleToggle('smsNotificationsEnabled')}
                      disabled={!phoneVerified}
                    />
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label 
                        htmlFor="smsCreekUpdates"
                        className={!formState.smsNotificationsEnabled || !phoneVerified ? "text-muted-foreground" : ""}
                      >
                        Creek Updates
                      </Label>
                      <Switch
                        id="smsCreekUpdates"
                        checked={formState.smsCreekUpdates}
                        onCheckedChange={() => handleToggle('smsCreekUpdates')}
                        disabled={!formState.smsNotificationsEnabled || !phoneVerified}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label 
                        htmlFor="smsFavoriteCreekUpdates"
                        className={!formState.smsNotificationsEnabled || !phoneVerified ? "text-muted-foreground" : ""}
                      >
                        Favorite Creek Updates
                      </Label>
                      <Switch
                        id="smsFavoriteCreekUpdates"
                        checked={formState.smsFavoriteCreekUpdates}
                        onCheckedChange={() => handleToggle('smsFavoriteCreekUpdates')}
                        disabled={!formState.smsNotificationsEnabled || !phoneVerified}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label 
                        htmlFor="smsSystemAnnouncements"
                        className={!formState.smsNotificationsEnabled || !phoneVerified ? "text-muted-foreground" : ""}
                      >
                        System Announcements
                      </Label>
                      <Switch
                        id="smsSystemAnnouncements"
                        checked={formState.smsSystemAnnouncements}
                        onCheckedChange={() => handleToggle('smsSystemAnnouncements')}
                        disabled={!formState.smsNotificationsEnabled || !phoneVerified}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="inapp">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BellIcon className="h-5 w-5" />
                In-App Notification Settings
              </CardTitle>
              <CardDescription>
                Control which notifications appear in the app
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="inAppNotificationsEnabled" className="text-base font-medium">
                      Enable In-App Notifications
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications within the application
                    </p>
                  </div>
                  <Switch
                    id="inAppNotificationsEnabled"
                    checked={formState.inAppNotificationsEnabled}
                    onCheckedChange={() => handleToggle('inAppNotificationsEnabled')}
                  />
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label 
                        htmlFor="inAppCreekUpdates" 
                        className={`text-base ${!formState.inAppNotificationsEnabled ? "text-muted-foreground" : ""}`}
                      >
                        Creek Updates
                      </Label>
                      <p className={`text-sm ${!formState.inAppNotificationsEnabled ? "text-muted-foreground" : "text-muted-foreground"}`}>
                        Notifications about water level and flow changes
                      </p>
                    </div>
                    <Switch
                      id="inAppCreekUpdates"
                      checked={formState.inAppCreekUpdates}
                      onCheckedChange={() => handleToggle('inAppCreekUpdates')}
                      disabled={!formState.inAppNotificationsEnabled}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label 
                        htmlFor="inAppFavoriteCreekUpdates" 
                        className={`text-base ${!formState.inAppNotificationsEnabled ? "text-muted-foreground" : ""}`}
                      >
                        Favorite Creek Updates
                      </Label>
                      <p className={`text-sm ${!formState.inAppNotificationsEnabled ? "text-muted-foreground" : "text-muted-foreground"}`}>
                        Notifications about your favorite creeks
                      </p>
                    </div>
                    <Switch
                      id="inAppFavoriteCreekUpdates"
                      checked={formState.inAppFavoriteCreekUpdates}
                      onCheckedChange={() => handleToggle('inAppFavoriteCreekUpdates')}
                      disabled={!formState.inAppNotificationsEnabled}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label 
                        htmlFor="inAppSystemAnnouncements" 
                        className={`text-base ${!formState.inAppNotificationsEnabled ? "text-muted-foreground" : ""}`}
                      >
                        System Announcements
                      </Label>
                      <p className={`text-sm ${!formState.inAppNotificationsEnabled ? "text-muted-foreground" : "text-muted-foreground"}`}>
                        Important system announcements and updates
                      </p>
                    </div>
                    <Switch
                      id="inAppSystemAnnouncements"
                      checked={formState.inAppSystemAnnouncements}
                      onCheckedChange={() => handleToggle('inAppSystemAnnouncements')}
                      disabled={!formState.inAppNotificationsEnabled}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="email">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MailIcon className="h-5 w-5" />
                Email Notification Settings
              </CardTitle>
              <CardDescription>
                Control which notifications are sent to your email
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="emailNotificationsEnabled" className="text-base font-medium">
                      Enable Email Notifications
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications via email
                    </p>
                  </div>
                  <Switch
                    id="emailNotificationsEnabled"
                    checked={formState.emailNotificationsEnabled}
                    onCheckedChange={() => handleToggle('emailNotificationsEnabled')}
                  />
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label 
                        htmlFor="emailCreekUpdates" 
                        className={`text-base ${!formState.emailNotificationsEnabled ? "text-muted-foreground" : ""}`}
                      >
                        Creek Updates
                      </Label>
                      <p className={`text-sm ${!formState.emailNotificationsEnabled ? "text-muted-foreground" : "text-muted-foreground"}`}>
                        Email notifications about water level and flow changes
                      </p>
                    </div>
                    <Switch
                      id="emailCreekUpdates"
                      checked={formState.emailCreekUpdates}
                      onCheckedChange={() => handleToggle('emailCreekUpdates')}
                      disabled={!formState.emailNotificationsEnabled}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label 
                        htmlFor="emailFavoriteCreekUpdates" 
                        className={`text-base ${!formState.emailNotificationsEnabled ? "text-muted-foreground" : ""}`}
                      >
                        Favorite Creek Updates
                      </Label>
                      <p className={`text-sm ${!formState.emailNotificationsEnabled ? "text-muted-foreground" : "text-muted-foreground"}`}>
                        Email notifications about your favorite creeks
                      </p>
                    </div>
                    <Switch
                      id="emailFavoriteCreekUpdates"
                      checked={formState.emailFavoriteCreekUpdates}
                      onCheckedChange={() => handleToggle('emailFavoriteCreekUpdates')}
                      disabled={!formState.emailNotificationsEnabled}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label 
                        htmlFor="emailSystemAnnouncements" 
                        className={`text-base ${!formState.emailNotificationsEnabled ? "text-muted-foreground" : ""}`}
                      >
                        System Announcements
                      </Label>
                      <p className={`text-sm ${!formState.emailNotificationsEnabled ? "text-muted-foreground" : "text-muted-foreground"}`}>
                        Important system announcements and updates via email
                      </p>
                    </div>
                    <Switch
                      id="emailSystemAnnouncements"
                      checked={formState.emailSystemAnnouncements}
                      onCheckedChange={() => handleToggle('emailSystemAnnouncements')}
                      disabled={!formState.emailNotificationsEnabled}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sms">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PhoneIcon className="h-5 w-5" />
                SMS Notification Settings
              </CardTitle>
              <CardDescription>
                Control which notifications are sent to your phone
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="smsNotificationsEnabled" className="text-base font-medium">
                      Enable SMS Notifications
                    </Label>
                    {phoneVerified ? (
                      <p className="text-sm text-muted-foreground">
                        Send text messages to {phoneNumber}
                      </p>
                    ) : (
                      <div className="text-sm text-amber-600 flex items-center gap-1">
                        Please verify your phone number in profile settings
                      </div>
                    )}
                  </div>
                  <Switch
                    id="smsNotificationsEnabled"
                    checked={formState.smsNotificationsEnabled}
                    onCheckedChange={() => handleToggle('smsNotificationsEnabled')}
                    disabled={!phoneVerified}
                  />
                </div>
                
                <Separator />
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label 
                        htmlFor="smsCreekUpdates" 
                        className={`text-base ${!formState.smsNotificationsEnabled || !phoneVerified ? "text-muted-foreground" : ""}`}
                      >
                        Creek Updates
                      </Label>
                      <p className={`text-sm ${!formState.smsNotificationsEnabled || !phoneVerified ? "text-muted-foreground" : "text-muted-foreground"}`}>
                        SMS notifications about water level and flow changes
                      </p>
                    </div>
                    <Switch
                      id="smsCreekUpdates"
                      checked={formState.smsCreekUpdates}
                      onCheckedChange={() => handleToggle('smsCreekUpdates')}
                      disabled={!formState.smsNotificationsEnabled || !phoneVerified}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label 
                        htmlFor="smsFavoriteCreekUpdates" 
                        className={`text-base ${!formState.smsNotificationsEnabled || !phoneVerified ? "text-muted-foreground" : ""}`}
                      >
                        Favorite Creek Updates
                      </Label>
                      <p className={`text-sm ${!formState.smsNotificationsEnabled || !phoneVerified ? "text-muted-foreground" : "text-muted-foreground"}`}>
                        SMS notifications about your favorite creeks
                      </p>
                    </div>
                    <Switch
                      id="smsFavoriteCreekUpdates"
                      checked={formState.smsFavoriteCreekUpdates}
                      onCheckedChange={() => handleToggle('smsFavoriteCreekUpdates')}
                      disabled={!formState.smsNotificationsEnabled || !phoneVerified}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label 
                        htmlFor="smsSystemAnnouncements" 
                        className={`text-base ${!formState.smsNotificationsEnabled || !phoneVerified ? "text-muted-foreground" : ""}`}
                      >
                        System Announcements
                      </Label>
                      <p className={`text-sm ${!formState.smsNotificationsEnabled || !phoneVerified ? "text-muted-foreground" : "text-muted-foreground"}`}>
                        Important system announcements and updates via SMS
                      </p>
                    </div>
                    <Switch
                      id="smsSystemAnnouncements"
                      checked={formState.smsSystemAnnouncements}
                      onCheckedChange={() => handleToggle('smsSystemAnnouncements')}
                      disabled={!formState.smsNotificationsEnabled || !phoneVerified}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}