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
  const [message, setMessage] = useState('');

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
      // Merge with existing settings to prevent overwriting
      const currentSettings = settings || {
        maintenanceMode: false,
        maintenanceMessage: '',
        registrationEnabled: true,
        cacheEnabled: false
      };
      
      const updatedSettings = {
        ...currentSettings,
        ...newSettings,
        maintenanceMode: newSettings.maintenanceMode !== undefined ? Boolean(newSettings.maintenanceMode) : currentSettings.maintenanceMode,
        maintenanceMessage: newSettings.maintenanceMessage !== undefined ? newSettings.maintenanceMessage : currentSettings.maintenanceMessage,
        registrationEnabled: newSettings.registrationEnabled !== undefined ? Boolean(newSettings.registrationEnabled) : currentSettings.registrationEnabled,
        cacheEnabled: newSettings.cacheEnabled !== undefined ? Boolean(newSettings.cacheEnabled) : currentSettings.cacheEnabled
      };

      const response = await fetch('/api/admin/site-settings', {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(updatedSettings),
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update settings');
      }
      return data;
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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  const updateSettings = (newSettings: Partial<SiteSettings>) => {
    mutation.mutate({...newSettings});
  }

  return (
    <div className="space-y-8">
      <div className="border-b pb-8">
        <h1 className="text-4xl font-bold">Site Settings</h1>
        <p className="text-muted-foreground mt-2">Manage global site configuration</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>General Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <Label>Maintenance Mode</Label>
                <p className="text-sm text-muted-foreground">
                  Enable to show maintenance page to users
                </p>
              </div>
              <Checkbox
                checked={settings?.maintenanceMode}
                onCheckedChange={(checked) => 
                  updateSettings({ maintenanceMode: checked, maintenanceMessage: message })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Maintenance Message</Label>
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onBlur={() => updateSettings({ maintenanceMessage: message })}
                placeholder="Enter maintenance message..."
              />
            </div>
          </div>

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
                    updateSettings({ registrationEnabled: checked })
                  }
                }}
              />
          </div>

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
                    updateSettings({ cacheEnabled: checked })
                  }
                }}
              />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}