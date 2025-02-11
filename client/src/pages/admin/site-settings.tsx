
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";

export default function SiteSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: ['/api/admin/site-settings'],
    queryFn: async () => {
      const response = await fetch('/api/admin/site-settings');
      if (!response.ok) throw new Error('Failed to fetch site settings');
      return response.json();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (cacheEnabled: boolean) => {
      const response = await fetch('/api/admin/site-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cacheEnabled }),
      });
      if (!response.ok) throw new Error('Failed to update site settings');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/site-settings'] });
      toast({ title: 'Site settings updated successfully' });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to update site settings',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return (
    <div className="container mx-auto py-6">
      <Card>
        <CardHeader>
          <CardTitle>Site Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <Label htmlFor="cache-toggle">Enable Site Caching</Label>
            <Switch
              id="cache-toggle"
              checked={settings?.cacheEnabled ?? true}
              onCheckedChange={(checked) => updateMutation.mutate(checked)}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
