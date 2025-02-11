
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';

export default function SiteSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['/api/admin/site-settings'],
    queryFn: async () => {
      const response = await fetch('/api/admin/site-settings');
      if (!response.ok) throw new Error('Failed to fetch settings');
      return response.json();
    },
  });

  const updateSettings = useMutation({
    mutationFn: async (newSettings: { databaseCaching?: boolean; templateCaching?: boolean }) => {
      const response = await fetch('/api/admin/site-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings),
      });
      if (!response.ok) throw new Error('Failed to update settings');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/site-settings'] });
      toast({ title: 'Settings updated successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to update settings', variant: 'destructive' });
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6 p-6">
      <div className="border-b pb-8">
        <h1 className="text-4xl font-bold">Site Settings</h1>
        <p className="text-muted-foreground mt-2">Manage global site settings and caching</p>
      </div>

      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Database Caching</h3>
              <p className="text-sm text-muted-foreground">Enable or disable database query caching</p>
            </div>
            <Switch
              checked={settings?.databaseCaching}
              onCheckedChange={(checked) => updateSettings.mutate({ databaseCaching: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Template Caching</h3>
              <p className="text-sm text-muted-foreground">Enable or disable template/component caching</p>
            </div>
            <Switch
              checked={settings?.templateCaching}
              onCheckedChange={(checked) => updateSettings.mutate({ templateCaching: checked })}
            />
          </div>
        </div>
      </Card>
    </div>
  );
}
