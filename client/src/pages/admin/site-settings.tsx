
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function SiteSettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: settings, isLoading } = useQuery({
    queryKey: ['site-settings'],
    queryFn: async () => {
      const response = await fetch('/api/admin/site-settings');
      if (!response.ok) throw new Error('Failed to fetch settings');
      return response.json();
    }
  });

  const mutation = useMutation({
    mutationFn: async (newSettings: { cacheEnabled: boolean }) => {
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
        title: "Success",
        description: "Settings updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  });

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
        <p className="text-muted-foreground mt-2 text-lg">
          Manage global site settings
        </p>
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label>Cache Enabled</Label>
            <p className="text-sm text-muted-foreground">
              Toggle site-wide caching
            </p>
          </div>
          <Switch
            checked={settings?.cacheEnabled}
            onCheckedChange={(checked) => mutation.mutate({ cacheEnabled: checked })}
          />
        </div>
      </Card>
    </div>
  );
}
