import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, RefreshCw, Trash2, Database, Settings, RotateCw } from 'lucide-react';
import WordPressConfig from '@/components/admin/wordpress-config';

export default function WordPressAdmin() {
  const queryClient = useQueryClient();
  
  const { data: stats, isLoading: isLoadingStats } = useQuery({
    queryKey: ['/api/wordpress/stats'],
    queryFn: async () => {
      const res = await fetch('/api/wordpress/stats');
      return res.json();
    },
  });
  
  const clearCacheMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/wordpress/clear-cache', {
        method: 'POST',
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wordpress/stats'] });
    },
  });
  
  const handleClearCache = () => {
    if (confirm('Are you sure you want to clear the WordPress cache? This will slow down the site temporarily while the cache is rebuilt.')) {
      clearCacheMutation.mutate();
    }
  };
  
  const syncMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/wordpress/sync', {
        method: 'POST',
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wordpress/stats'] });
    },
  });
  
  const handleSync = () => {
    syncMutation.mutate();
  };
  
  return (
    <>
      <Helmet>
        <title>WordPress Integration | Admin</title>
      </Helmet>
      
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">WordPress Integration</h1>
            <p className="text-muted-foreground">
              Manage WordPress integration settings and content cache
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleSync}
              disabled={syncMutation.isPending}
              variant="outline"
              size="sm"
            >
              {syncMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 
                  Syncing...
                </>
              ) : (
                <>
                  <RotateCw className="mr-2 h-4 w-4" /> 
                  Sync Content
                </>
              )}
            </Button>
            <Button
              onClick={handleClearCache}
              disabled={clearCacheMutation.isPending}
              variant={clearCacheMutation.isPending ? "outline" : "destructive"}
              size="sm"
            >
              {clearCacheMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> 
                  Clearing...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" /> 
                  Clear Cache
                </>
              )}
            </Button>
          </div>
        </div>
        
        {syncMutation.isSuccess && (
          <Alert variant="success" className="bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800">
            <RefreshCw className="h-4 w-4" />
            <AlertTitle>Sync Complete</AlertTitle>
            <AlertDescription>
              WordPress content has been successfully synchronized.
            </AlertDescription>
          </Alert>
        )}
        
        {clearCacheMutation.isSuccess && (
          <Alert variant="success" className="bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800">
            <Trash2 className="h-4 w-4" />
            <AlertTitle>Cache Cleared</AlertTitle>
            <AlertDescription>
              WordPress cache has been successfully cleared.
            </AlertDescription>
          </Alert>
        )}
        
        <Tabs defaultValue="stats">
          <TabsList>
            <TabsTrigger value="stats">
              <Database className="h-4 w-4 mr-2" />
              Cache Statistics
            </TabsTrigger>
            <TabsTrigger value="configuration">
              <Settings className="h-4 w-4 mr-2" />
              Configuration
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="stats" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Cache Statistics</CardTitle>
                <CardDescription>
                  Overview of cached WordPress content and performance metrics
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoadingStats ? (
                  <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h3 className="text-lg font-medium mb-2">Posts</h3>
                      <div className="text-3xl font-bold">{stats?.posts || 0}</div>
                      <p className="text-muted-foreground text-sm">cached items</p>
                    </div>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h3 className="text-lg font-medium mb-2">Pages</h3>
                      <div className="text-3xl font-bold">{stats?.pages || 0}</div>
                      <p className="text-muted-foreground text-sm">cached items</p>
                    </div>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <h3 className="text-lg font-medium mb-2">Total Size</h3>
                      <div className="text-3xl font-bold">{stats?.size || '0 KB'}</div>
                      <p className="text-muted-foreground text-sm">cache memory usage</p>
                    </div>
                  </div>
                )}
              </CardContent>
              <CardFooter className="flex justify-between border-t pt-6">
                <div className="text-sm text-muted-foreground">
                  {stats?.lastClear ? (
                    <>Cache last cleared: {new Date(stats.lastClear).toLocaleString()}</>
                  ) : (
                    <>Cache has not been cleared since server start</>
                  )}
                </div>
                <Badge variant="outline">TTL: {stats?.ttl || 3600}s</Badge>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="configuration" className="space-y-4 mt-6">
            <WordPressConfig />
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}