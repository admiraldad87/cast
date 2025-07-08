import React from 'react';
import { SocialLoginButtons } from '@/components/auth/SocialLoginButtons';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

export default function AuthTestPage() {
  const { toast } = useToast();

  // Fetch authentication status
  const { data: authStatus, isLoading } = useQuery<{
    services: {
      google?: { configured: boolean, enabled: boolean };
      facebook?: { configured: boolean, enabled: boolean };
      tiktok?: { configured: boolean, enabled: boolean };
    },
    version: string;
  }>({
    queryKey: ['/api/auth/status'],
    refetchOnWindowFocus: false,
    onError: (error) => {
      toast({
        title: "Error fetching auth status",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  return (
    <div className="container mx-auto py-10">
      <h1 className="text-3xl font-bold mb-6">Authentication Test Page</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Authentication Status</CardTitle>
            <CardDescription>Available authentication methods</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p>Loading authentication status...</p>
            ) : (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold">API Version: {authStatus?.version}</h3>
                </div>
                <div>
                  <h3 className="font-semibold">Google Authentication:</h3>
                  <p>Configured: {authStatus?.services?.google?.configured ? 'Yes' : 'No'}</p>
                  <p>Enabled: {authStatus?.services?.google?.enabled ? 'Yes' : 'No'}</p>
                </div>
                <div>
                  <h3 className="font-semibold">Facebook Authentication:</h3>
                  <p>Configured: {authStatus?.services?.facebook?.configured ? 'Yes' : 'No'}</p>
                  <p>Enabled: {authStatus?.services?.facebook?.enabled ? 'Yes' : 'No'}</p>
                </div>
                <div>
                  <h3 className="font-semibold">TikTok Authentication:</h3>
                  <p>Configured: {authStatus?.services?.tiktok?.configured ? 'Yes' : 'No'}</p>
                  <p>Enabled: {authStatus?.services?.tiktok?.enabled ? 'Yes' : 'No'}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <SocialLoginButtons
          title="Login Options"
          description="Choose a social login method"
        />
      </div>
    </div>
  );
}