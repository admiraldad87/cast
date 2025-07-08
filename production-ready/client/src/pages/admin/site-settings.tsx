import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { useState } from 'react';

interface SiteSettings {
  maintenanceMode: boolean;
  maintenanceMessage?: string;
  registrationEnabled: boolean;
  cacheEnabled: boolean;
}

  export default function SiteSettings() {
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [message, setMessage] = useState<string>("");

    // Fetch settings from the database
    const { data: settings, isLoading } = useQuery<SiteSettings>({
      queryKey: ['site-settings'],
      queryFn: async () => {
        const response = await fetch('/api/admin/site-settings');
        if (!response.ok) throw new Error('Failed to fetch site settings');
        const data = await response.json();
        setMessage(data.maintenanceMessage || '');
        return data;
      },
    });

    const mutation = useMutation({
      mutationFn: async (newSettings: Partial<SiteSettings>) => {
        const response = await fetch('/api/admin/site-settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newSettings),
        });
        if (!response.ok) throw new Error('Failed to update settings');
        return response.json();
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['site-settings'] });
        toast({
          title: 'Success',
          description: 'Site settings updated successfully',
        });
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
    
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }


    return (
      <div className="space-y-8">
        <div className="border-b pb-8">
          <h1 className="text-4xl font-bold">Site Settings</h1>
          <p className="text-muted-foreground mt-2">Manage global site configuration</p>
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
      </div>
    );
}