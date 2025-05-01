import React from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, RefreshCw, Trash } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import AdminHeader from '@/components/admin/admin-header';
import Link from '@/components/ui/link';
import WordPressConfig from '@/components/admin/wordpress-config';
import { apiRequest } from '@/lib/queryClient';

export default function WordPressAdmin() {
  const { toast } = useToast();
  
  // Get WordPress integration statistics
  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ['/api/wordpress/stats'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/wordpress/stats');
      return await res.json();
    }
  });

  // Clear cache mutation
  const clearCacheMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/wordpress/clear-cache');
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Cache Cleared',
        description: 'WordPress content cache has been successfully cleared.',
      });
      refetch();
    },
    onError: (error) => {
      toast({
        title: 'Cache Clear Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred.',
        variant: 'destructive',
      });
    }
  });

  // Sync content mutation
  const syncContentMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/wordpress/sync');
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Content Synced',
        description: 'WordPress content has been successfully synchronized.',
      });
      refetch();
    },
    onError: (error) => {
      toast({
        title: 'Sync Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred.',
        variant: 'destructive',
      });
    }
  });

  return (
    <div className="container p-4 max-w-5xl">
      <AdminHeader 
        title="WordPress Integration" 
        description="Manage WordPress integration settings, view statistics, and control content caching." 
      />

      <Tabs defaultValue="dashboard">
        <TabsList className="mb-4">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="configuration">Configuration</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Connection Status</CardTitle>
                <CardDescription>Current WordPress connection details</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center h-20">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Status:</span>
                      <Badge variant={stats?.connectionStatus === 'connected' ? 'success' : 'destructive'}>
                        {stats?.connectionStatus === 'connected' ? 'Connected' : 'Disconnected'}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Last Sync:</span>
                      <span>{stats?.lastSync ? new Date(stats.lastSync).toLocaleString() : 'Never'}</span>
                    </div>
                    <Button 
                      onClick={() => refetch()}
                      variant="outline"
                      size="sm"
                      className="w-full mt-2"
                    >
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Refresh Status
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Content Statistics</CardTitle>
                <CardDescription>Available WordPress content</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center h-20">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Posts:</span>
                      <span>{stats?.posts || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Pages:</span>
                      <span>{stats?.pages || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Categories:</span>
                      <span>{stats?.categories || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Cache Size:</span>
                      <span>{stats?.cacheSize ? `${stats.cacheSize} KB` : '0 KB'}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Content Actions</CardTitle>
                <CardDescription>Manage WordPress content</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Button 
                    onClick={() => syncContentMutation.mutate()} 
                    className="w-full"
                    disabled={syncContentMutation.isPending}
                  >
                    {syncContentMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Sync Content
                  </Button>

                  <Button 
                    onClick={() => clearCacheMutation.mutate()} 
                    variant="outline"
                    className="w-full"
                    disabled={clearCacheMutation.isPending}
                  >
                    {clearCacheMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    <Trash className="mr-2 h-4 w-4" />
                    Clear Content Cache
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Preview Content</CardTitle>
                <CardDescription>View published WordPress content</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col space-y-2">
                  <Link href="/blog" className="text-primary hover:underline">
                    View Blog
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    Preview how WordPress content is displayed on your site.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="configuration">
          <Card>
            <CardHeader>
              <CardTitle>WordPress Configuration</CardTitle>
              <CardDescription>
                Configure the connection to your WordPress site
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WordPressConfig />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="content">
          <Card>
            <CardHeader>
              <CardTitle>WordPress Content</CardTitle>
              <CardDescription>
                Preview and manage imported WordPress content
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Content from your WordPress site is automatically synchronized based on your configuration settings.
                  You can manually sync content using the button below, or view the content on your site.
                </p>
                
                <div className="flex space-x-4">
                  <Button 
                    onClick={() => syncContentMutation.mutate()} 
                    disabled={syncContentMutation.isPending}
                  >
                    {syncContentMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Sync Latest Content
                  </Button>

                  <Link href="/blog">
                    <Button variant="outline">
                      View Blog
                    </Button>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}