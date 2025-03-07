import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SiteSettings {
  maintenanceMode: boolean;
  maintenanceMessage?: string;
  registrationEnabled: boolean;
  cacheEnabled: boolean;
  updatedAt?: string;
  updatedBy?: number;
}

export default function SiteSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string>("");
  const [messageChanged, setMessageChanged] = useState(false);

  // Fetch settings from the database
  const { data: settings, isLoading, error: fetchError } = useQuery<SiteSettings>({
    queryKey: ['site-settings'],
    queryFn: async () => {
      // Use the standard site settings endpoint to be consistent
      const response = await fetch('/api/site-settings');
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch site settings');
      }
      const data = await response.json();
      setMessage(data.maintenanceMessage || '');
      return data;
    },
  });

  const mutation = useMutation({
    mutationFn: async (newSettings: Partial<SiteSettings>) => {
      // Use the standard site settings endpoint to be consistent
      const response = await fetch('/api/site-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update settings');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['site-settings'] });
      toast({
        title: 'Success',
        description: 'Site settings updated successfully',
      });
      setMessageChanged(false);
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Update settings function
  const updateSettings = (newSettings: Partial<SiteSettings>) => {
    mutation.mutate({...newSettings});
  };
  
  // Handle message update
  const handleMessageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value);
    setMessageChanged(true);
  };
  
  const saveMessage = () => {
    updateSettings({ maintenanceMessage: message });
  };
    
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }
  
  if (fetchError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <div className="text-red-500 text-lg font-medium">Error loading settings</div>
        <p className="text-muted-foreground">{(fetchError as Error).message}</p>
        <Button 
          onClick={() => queryClient.invalidateQueries({ queryKey: ['site-settings'] })}
        >
          Retry
        </Button>
      </div>
    );
  }


    return (
      <div className="space-y-8">
        <div className="border-b pb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold">Site Settings</h1>
            <p className="text-muted-foreground mt-2">Manage global site configuration</p>
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant={settings?.maintenanceMode ? "default" : "outline"}
              onClick={() => window.open('/maintenance-test', '_blank')}
              className="gap-2"
            >
              <span>Test Maintenance</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>
            </Button>
            
            <Button 
              variant="outline"
              onClick={() => window.open('/', '_blank')}
              className="gap-2"
            >
              <span>Test Site</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>
            </Button>
          </div>
        </div>

        {/* Maintenance Mode Checkbox */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label>Maintenance Mode</Label>
            <p className="text-sm text-muted-foreground">
              Turn on maintenance mode for the site
            </p>
          </div>
          <Checkbox
            checked={settings?.maintenanceMode || false}
            onCheckedChange={(checked) => {
              if (typeof checked === 'boolean') {
                updateSettings({ maintenanceMode: checked });
              }
            }}
          />
        </div>
        
        {/* Maintenance Message */}
        <div className="space-y-2">
          <Label htmlFor="maintenanceMessage">Maintenance Message</Label>
          <div className="flex space-x-2">
            <Input
              id="maintenanceMessage"
              placeholder="Enter message to display during maintenance"
              value={message}
              onChange={handleMessageChange}
              className="flex-1"
            />
            <Button 
              onClick={saveMessage} 
              disabled={!messageChanged || mutation.isPending}
              size="sm"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving
                </>
              ) : (
                'Save'
              )}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            This message will be displayed to users when maintenance mode is enabled
          </p>
        </div>

        {/* User Registration Checkbox */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label>User Registration</Label>
            <p className="text-sm text-muted-foreground">
              Allow new users to register
            </p>
          </div>
          <Checkbox
            checked={settings?.registrationEnabled || false}
            onCheckedChange={(checked) => {
              if (typeof checked === 'boolean') {
                updateSettings({ registrationEnabled: checked });
              }
            }}
          />
        </div>

        {/* Site Caching Checkbox */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label>Site Caching</Label>
            <p className="text-sm text-muted-foreground">
              Enable site-wide caching
            </p>
          </div>
          <Checkbox
            checked={settings?.cacheEnabled || false}
            onCheckedChange={(checked) => {
              if (typeof checked === 'boolean') {
                updateSettings({ cacheEnabled: checked });
              }
            }}
          />
        </div>
        
        {/* Last update information */}
        {settings?.updatedAt && (
          <Card className="bg-muted/50 mt-8">
            <CardContent className="pt-6">
              <div className="text-sm text-muted-foreground">
                <span className="font-medium">Last updated:</span>{' '}
                {new Date(settings.updatedAt).toLocaleString()}
                {settings.updatedBy && (
                  <span className="ml-2">
                    by user ID: {settings.updatedBy}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
}