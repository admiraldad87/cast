
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';

export default function MaintenancePage() {
  const { data: settings } = useQuery({
    queryKey: ['site-settings'],
    queryFn: async () => {
      const response = await fetch('/api/site-settings');
      if (!response.ok) throw new Error('Failed to fetch site settings');
      return response.json();
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-lg w-full">
        <CardHeader>
          <CardTitle className="text-center">Site Maintenance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center">
            <img 
              src="/assets/current-casts-logo.jpg" 
              alt="Logo" 
              className="mx-auto h-20 w-auto mb-6"
            />
            <p className="text-lg text-muted-foreground">
              {settings?.maintenanceMessage || 'We are currently performing maintenance. Please check back soon.'}
            </p>
          </div>
          <Separator />
          <div className="text-sm text-center text-muted-foreground">
            <p>Last updated: {format(new Date(), 'PPp')}</p>
            <p>We appreciate your patience.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
