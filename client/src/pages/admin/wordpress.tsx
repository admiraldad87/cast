import React from "react";
import { Helmet } from "react-helmet";
import WordPressConfig from "@/components/admin/wordpress-config";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface WordPressConfigData {
  apiUrl: string;
  enabled: boolean;
  cacheEnabled: boolean;
  cacheTTL: number;
  postsPerPage: number;
}

const AdminWordPressPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  
  // Fetch WordPress configuration for admin URL
  const { data: wpConfig } = useQuery<WordPressConfigData>({
    queryKey: ["/api/wordpress/config"],
  });
  
  // Extract base WordPress URL from API URL
  const getWordPressAdminUrl = () => {
    if (!wpConfig?.apiUrl) return "";
    
    // Remove trailing /wp-json/wp/v2 to get base URL
    const baseUrl = wpConfig.apiUrl.replace(/\/wp-json\/wp\/v2\/?$/, "");
    return `${baseUrl}/wp-admin`;
  };

  const handleRefreshAllData = async () => {
    setIsRefreshing(true);
    try {
      // Invalidate all WordPress related queries
      await queryClient.invalidateQueries({
        queryKey: ["/api/wordpress"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["/api/wordpress/config"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["/api/wordpress/posts"],
      });
      await queryClient.invalidateQueries({
        queryKey: ["/api/wordpress/categories"],
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>WordPress Management | OurCasts Admin</title>
      </Helmet>

      <div className="space-y-6 p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              WordPress Management
            </h1>
            <p className="text-muted-foreground">
              Configure and manage WordPress integration settings
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => window.open(getWordPressAdminUrl(), '_blank')}
              disabled={!wpConfig?.apiUrl}
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              WordPress Admin
            </Button>
            <Button
              variant="outline"
              onClick={handleRefreshAllData}
              disabled={isRefreshing}
            >
              {isRefreshing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Refreshing...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh Data
                </>
              )}
            </Button>
          </div>
        </div>

        <Tabs defaultValue="settings">
          <TabsList className="mb-4">
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
          </TabsList>

          <TabsContent value="settings" className="space-y-4">
            <WordPressConfig />
          </TabsContent>

          <TabsContent value="content" className="space-y-4">
            <div className="rounded-lg border p-6 bg-card text-card-foreground">
              <h3 className="text-lg font-medium mb-2">WordPress Content Management</h3>
              <p className="text-muted-foreground mb-4">
                Content management features coming soon. These will include:
              </p>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                <li>Manually syncing specific pages or posts</li>
                <li>Setting featured posts for the homepage</li>
                <li>Managing category display order</li>
                <li>Configuring related posts settings</li>
              </ul>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
};

export default AdminWordPressPage;