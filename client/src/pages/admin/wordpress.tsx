import React from "react";
import AdminLayout from "@/components/admin/layout";
import { usePermission } from "@/hooks/use-permission";
import { Helmet } from "react-helmet";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import WordPressConfig from "@/components/admin/wordpress-config";
import { Separator } from "@/components/ui/separator";

const WordPressAdminPage = () => {
  const hasPermission = usePermission("manage-wordpress");
  
  // Fetch WordPress stats
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ["/api/wordpress/stats"],
    queryFn: async () => {
      try {
        // Fetch posts count
        const postsRes = await fetch("/api/wordpress/posts?perPage=1");
        const postsData = await postsRes.json();
        
        // Fetch categories
        const categoriesRes = await fetch("/api/wordpress/categories");
        const categoriesData = await categoriesRes.json();
        
        // Fetch pages
        const pagesRes = await fetch("/api/wordpress/pages");
        const pagesData = await pagesRes.json();
        
        return {
          postsCount: postsData.total || 0,
          categoriesCount: categoriesData.length || 0,
          pagesCount: pagesData.length || 0,
          lastFetched: new Date().toISOString(),
        };
      } catch (error) {
        console.error("Error fetching WordPress stats:", error);
        return {
          postsCount: 0,
          categoriesCount: 0,
          pagesCount: 0,
          lastFetched: null,
        };
      }
    },
    enabled: hasPermission,
    refetchOnWindowFocus: false,
  });

  // Check if user has permission to access this page
  if (hasPermission === false) {
    return (
      <AdminLayout>
        <Helmet>
          <title>WordPress Admin - OurCasts</title>
        </Helmet>
        <div className="p-4">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Access Denied</AlertTitle>
            <AlertDescription>
              You do not have permission to access the WordPress administration page.
            </AlertDescription>
          </Alert>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Helmet>
        <title>WordPress Admin - OurCasts</title>
      </Helmet>
      <div className="p-4 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">WordPress Integration</h1>
            <p className="text-muted-foreground">
              Manage content integration with WordPress
            </p>
          </div>
          <div>
            <Badge variant="outline" className="text-sm py-1 bg-primary/10">
              Admin Only
            </Badge>
          </div>
        </div>

        <Tabs defaultValue="settings" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="stats">Statistics</TabsTrigger>
          </TabsList>
          
          <TabsContent value="settings" className="mt-0">
            <WordPressConfig />
          </TabsContent>
          
          <TabsContent value="stats" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle>WordPress Content Statistics</CardTitle>
                <CardDescription>
                  Overview of content available from the connected WordPress site
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : error ? (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>
                      Failed to fetch WordPress statistics
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Card>
                        <CardHeader className="py-4">
                          <CardTitle className="text-xl">Blog Posts</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-4xl font-bold">{stats?.postsCount || 0}</p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader className="py-4">
                          <CardTitle className="text-xl">Categories</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-4xl font-bold">{stats?.categoriesCount || 0}</p>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader className="py-4">
                          <CardTitle className="text-xl">Pages</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-4xl font-bold">{stats?.pagesCount || 0}</p>
                        </CardContent>
                      </Card>
                    </div>
                    
                    <Separator />
                    
                    <div className="text-sm text-muted-foreground">
                      <p>
                        Last fetched: {stats?.lastFetched 
                          ? new Date(stats.lastFetched).toLocaleString() 
                          : 'Never'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
};

export default WordPressAdminPage;