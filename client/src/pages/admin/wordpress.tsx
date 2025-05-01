import React from 'react';
import AdminLayout from '@/components/admin/layout';
import AdminHeader from '@/components/admin/admin-header';
import WordPressConfig from '@/components/admin/wordpress-config';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Loader2, RefreshCw, Database } from 'lucide-react';
import Link from '@/components/ui/link';

export default function WordPressAdmin() {
  const [activeTab, setActiveTab] = React.useState('config');

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery({
    queryKey: ['/api/wordpress/stats'],
    queryFn: async () => {
      try {
        const response = await apiRequest('GET', '/api/wordpress/stats');
        return await response.json();
      } catch (error) {
        console.error('Error fetching WordPress stats', error);
        return {
          posts: 0,
          pages: 0,
          categories: 0,
          lastSync: null,
          cacheSize: 0,
          connectionStatus: 'disconnected'
        };
      }
    }
  });

  const handleClearCache = async () => {
    try {
      await apiRequest('POST', '/api/wordpress/clear-cache');
      toast({
        title: 'Cache cleared',
        description: 'WordPress content cache has been cleared successfully.',
      });
      refetchStats();
    } catch (error) {
      toast({
        title: 'Failed to clear cache',
        description: error instanceof Error ? error.message : 'An unknown error occurred',
        variant: 'destructive',
      });
    }
  };

  const handleSyncContent = async () => {
    try {
      await apiRequest('POST', '/api/wordpress/sync');
      toast({
        title: 'Content synced',
        description: 'WordPress content has been synced successfully.',
      });
      refetchStats();
    } catch (error) {
      toast({
        title: 'Failed to sync content',
        description: error instanceof Error ? error.message : 'An unknown error occurred',
        variant: 'destructive',
      });
    }
  };

  return (
    <AdminLayout>
      <AdminHeader title="WordPress Integration" description="Manage WordPress CMS integration" />
      
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="config">Configuration</TabsTrigger>
          <TabsTrigger value="status">Status & Management</TabsTrigger>
          <TabsTrigger value="content">Content Preview</TabsTrigger>
        </TabsList>
        
        <TabsContent value="config" className="space-y-4">
          <WordPressConfig />
        </TabsContent>
        
        <TabsContent value="status" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>WordPress Connection Status</CardTitle>
              <CardDescription>
                View statistics and manage WordPress content synchronization
              </CardDescription>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="flex justify-center items-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-card border rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-2">Connection Status</div>
                      <div className="flex items-center">
                        <div className={`h-3 w-3 rounded-full mr-2 ${stats?.connectionStatus === 'connected' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        <div className="font-medium">
                          {stats?.connectionStatus === 'connected' ? 'Connected' : 'Disconnected'}
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-2">Posts & Pages</div>
                      <div className="text-2xl font-bold">
                        {stats?.posts || 0} posts, {stats?.pages || 0} pages
                      </div>
                    </div>
                    
                    <div className="bg-card border rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-2">Categories</div>
                      <div className="text-2xl font-bold">
                        {stats?.categories || 0}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1 bg-card border rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-2">Last Sync</div>
                      <div className="font-medium">
                        {stats?.lastSync ? new Date(stats.lastSync).toLocaleString() : 'Never'}
                      </div>
                    </div>
                    
                    <div className="flex-1 bg-card border rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-2">Cache Size</div>
                      <div className="font-medium">
                        {stats?.cacheSize ? `${(stats.cacheSize / 1024).toFixed(2)} KB` : '0 KB'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between gap-4 pt-4">
                    <Button 
                      variant="outline" 
                      onClick={handleClearCache}
                      className="flex items-center gap-2"
                    >
                      <Database className="h-4 w-4" />
                      Clear Content Cache
                    </Button>
                    
                    <Button 
                      onClick={handleSyncContent}
                      className="flex items-center gap-2"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Sync WordPress Content
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="content" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Content Preview</CardTitle>
              <CardDescription>
                Preview how WordPress content appears on your site
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex flex-col gap-3">
                  <h3 className="text-lg font-medium">Blog Posts</h3>
                  <div className="flex gap-3">
                    <Link href="/blog" className="text-primary hover:underline flex items-center gap-1" target="_blank">
                      View Blog Page
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-external-link"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg>
                    </Link>
                  </div>
                </div>
                
                <div className="border-t pt-4">
                  <div className="flex flex-col gap-3">
                    <h3 className="text-lg font-medium">WordPress Pages</h3>
                    <p className="text-muted-foreground">
                      WordPress pages are accessible at <code className="bg-muted px-1 py-0.5 rounded">/page/[slug]</code>
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminLayout>
  );
}