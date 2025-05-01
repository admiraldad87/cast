import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { AlertCircle, RefreshCw, Save, TestTube, Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { apiRequest } from "@/lib/queryClient";
import { Skeleton } from "@/components/ui/skeleton";

interface WordPressConfig {
  apiUrl: string;
  enabled: boolean;
  cacheEnabled: boolean;
  cacheTTL: number;
  postsPerPage: number;
}

const WordPressConfig: React.FC = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("settings");

  // Fetch current WordPress configuration
  const {
    data: config,
    isLoading,
    error,
    refetch,
  } = useQuery<WordPressConfig>({
    queryKey: ["/api/wordpress/config"],
  });

  // Create a form state
  const [formState, setFormState] = useState<WordPressConfig>({
    apiUrl: "",
    enabled: false,
    cacheEnabled: true,
    cacheTTL: 3600,
    postsPerPage: 10,
  });

  // Update form state when config is loaded
  React.useEffect(() => {
    if (config) {
      setFormState(config);
    }
  }, [config]);

  // Handler for input changes
  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: keyof WordPressConfig
  ) => {
    setFormState({
      ...formState,
      [field]:
        e.target.type === "checkbox"
          ? e.target.checked
          : e.target.type === "number"
          ? parseInt(e.target.value, 10)
          : e.target.value,
    });
  };

  const handleSwitchChange = (checked: boolean, field: keyof WordPressConfig) => {
    setFormState({
      ...formState,
      [field]: checked,
    });
  };

  // Save configuration mutation
  const saveMutation = useMutation({
    mutationFn: async (data: WordPressConfig) => {
      const response = await apiRequest(
        "POST",
        "/api/wordpress/config",
        data
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wordpress/config"] });
      toast({
        title: "Configuration Saved",
        description: "WordPress configuration has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error Saving Configuration",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  // Test connection mutation
  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest(
        "POST",
        "/api/wordpress/test-connection",
        { apiUrl: formState.apiUrl }
      );
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Connection Successful",
        description: `Connected to WordPress at ${formState.apiUrl}. Site title: ${data.title}`,
      });
    },
    onError: (error) => {
      toast({
        title: "Connection Failed",
        description: error instanceof Error ? error.message : "Could not connect to WordPress site",
        variant: "destructive",
      });
    },
  });

  // Clear cache mutation
  const clearCacheMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/wordpress/clear-cache");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Cache Cleared",
        description: "WordPress cache has been cleared successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error Clearing Cache",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    saveMutation.mutate(formState);
  };

  const handleTestConnection = () => {
    testConnectionMutation.mutate();
  };

  const handleClearCache = () => {
    clearCacheMutation.mutate();
  };

  if (isLoading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-1/2" />
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-10 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error Loading Configuration</AlertTitle>
        <AlertDescription>
          {error instanceof Error
            ? error.message
            : "Could not load WordPress configuration"}
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>WordPress Integration</CardTitle>
        <CardDescription>
          Configure the WordPress integration to display content from your WordPress site
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs
          defaultValue="settings"
          value={activeTab}
          onValueChange={setActiveTab}
        >
          <TabsList className="mb-4">
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="cache">Cache</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
          </TabsList>

          <TabsContent value="settings" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="wordpress-api-url">WordPress API URL</Label>
              <Input
                id="wordpress-api-url"
                placeholder="https://your-wordpress-site.com/wp-json/wp/v2"
                value={formState.apiUrl}
                onChange={(e) => handleInputChange(e, "apiUrl")}
              />
              <p className="text-sm text-muted-foreground">
                Enter the URL to your WordPress REST API. This is typically your WordPress site URL followed by /wp-json/wp/v2
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="wordpress-enabled"
                checked={formState.enabled}
                onCheckedChange={(checked) =>
                  handleSwitchChange(checked, "enabled")
                }
              />
              <Label htmlFor="wordpress-enabled">Enable WordPress Integration</Label>
            </div>

            <Button
              variant="outline"
              onClick={handleTestConnection}
              disabled={!formState.apiUrl || testConnectionMutation.isPending}
              className="mt-2"
            >
              {testConnectionMutation.isPending ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <TestTube className="mr-2 h-4 w-4" />
                  Test Connection
                </>
              )}
            </Button>
          </TabsContent>

          <TabsContent value="cache" className="space-y-4">
            <div className="flex items-center space-x-2">
              <Switch
                id="cache-enabled"
                checked={formState.cacheEnabled}
                onCheckedChange={(checked) =>
                  handleSwitchChange(checked, "cacheEnabled")
                }
              />
              <Label htmlFor="cache-enabled">Enable Content Caching</Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Cache WordPress content to improve performance. Recommended for production use.
            </p>

            <div className="space-y-2">
              <Label htmlFor="cache-ttl">Cache TTL (seconds)</Label>
              <Input
                id="cache-ttl"
                type="number"
                value={formState.cacheTTL}
                onChange={(e) => handleInputChange(e, "cacheTTL")}
                disabled={!formState.cacheEnabled}
              />
              <p className="text-sm text-muted-foreground">
                Time in seconds before cached content expires. Default: 3600 (1 hour)
              </p>
            </div>

            <Button
              variant="outline"
              onClick={handleClearCache}
              disabled={clearCacheMutation.isPending}
            >
              {clearCacheMutation.isPending ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Clearing...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Clear Cache
                </>
              )}
            </Button>
          </TabsContent>

          <TabsContent value="content" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="posts-per-page">Posts Per Page</Label>
              <Input
                id="posts-per-page"
                type="number"
                value={formState.postsPerPage}
                onChange={(e) => handleInputChange(e, "postsPerPage")}
              />
              <p className="text-sm text-muted-foreground">
                Number of posts to display per page. Default: 10
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={() => refetch()}>
          Reset
        </Button>
        <Button onClick={handleSave} disabled={saveMutation.isPending}>
          {saveMutation.isPending ? (
            <>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  );
};

export default WordPressConfig;