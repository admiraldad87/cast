import React from 'react';
import { Helmet } from 'react-helmet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import WordPressConfig from '@/components/admin/wordpress-config';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { InfoIcon } from 'lucide-react';

export default function WordPressAdminPage() {
  return (
    <>
      <Helmet>
        <title>WordPress Management | Admin Dashboard</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <h1 className="text-3xl font-bold mb-6">WordPress Management</h1>
        
        <Alert className="mb-6">
          <InfoIcon className="h-4 w-4" />
          <AlertTitle>Headless WordPress Integration</AlertTitle>
          <AlertDescription>
            Manage your WordPress integration settings here. This allows you to pull content from an existing WordPress site while maintaining the OurCasts look and feel.
          </AlertDescription>
        </Alert>
        
        <Tabs defaultValue="settings" className="space-y-4">
          <TabsList>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="cache">Cache Management</TabsTrigger>
          </TabsList>
          
          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>WordPress Connection</CardTitle>
                <CardDescription>
                  Configure the connection to your WordPress site
                </CardDescription>
              </CardHeader>
              <CardContent>
                <WordPressConfig />
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="content" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Content Management</CardTitle>
                <CardDescription>
                  View and manage WordPress content
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-4 text-muted-foreground">
                  Content is synced from your WordPress site based on your settings. 
                  Edit content directly in WordPress, and it will be reflected here.
                </p>
                <p className="text-sm text-muted-foreground italic">
                  Note: Content statistics and sync tools will be added in a future update.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="cache" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Cache Management</CardTitle>
                <CardDescription>
                  Manage content caching for optimal performance
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-4 text-muted-foreground">
                  WordPress content is cached to improve performance. You can adjust cache settings or clear the cache when needed.
                </p>
                <p className="text-sm text-muted-foreground italic">
                  Note: Cache statistics and management tools will be added in a future update.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}