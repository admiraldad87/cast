import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { 
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertCircle, CheckCircle, XCircle, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

// Define form schema
const formSchema = z.object({
  url: z.string().url("Must be a valid URL").or(z.literal("")),
  apiPath: z.string().default("/wp-json/wp/v2"),
  cacheTTL: z.coerce.number().int().min(0).max(86400),
  enableCaching: z.boolean().default(true),
  featuredImageSize: z.string().default("large"),
  excludedCategories: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

const WordPressConfig = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [testUrl, setTestUrl] = useState("");
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [testResult, setTestResult] = useState<{success: boolean; message: string} | null>(null);

  // Fetch current WordPress configuration
  const { data: config, isLoading, error } = useQuery({
    queryKey: ["/api/wordpress/config"],
    queryFn: async () => {
      const res = await fetch("/api/wordpress/config");
      if (!res.ok) throw new Error("Failed to fetch WordPress configuration");
      return res.json();
    },
  });

  // Initialize form
  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      url: "",
      apiPath: "/wp-json/wp/v2",
      cacheTTL: 3600,
      enableCaching: true,
      featuredImageSize: "large",
      excludedCategories: "",
    },
  });

  // Update form when config is loaded
  useEffect(() => {
    if (config) {
      form.reset({
        url: config.url || "",
        apiPath: config.apiPath || "/wp-json/wp/v2",
        cacheTTL: config.cacheTTL || 3600,
        enableCaching: config.enableCaching !== false,
        featuredImageSize: config.featuredImageSize || "large",
        excludedCategories: config.excludedCategories || "",
      });
      setTestUrl(config.url || "");
    }
  }, [config, form]);

  // Save configuration mutation
  const saveConfigMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await fetch("/api/wordpress/config", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error || "Failed to save WordPress configuration"
        );
      }
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Configuration saved",
        description: "WordPress settings have been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/wordpress/config"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to save configuration",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  // Clear cache mutation
  const clearCacheMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/wordpress/clear-cache", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) {
        throw new Error("Failed to clear WordPress cache");
      }
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Cache cleared",
        description: "WordPress cache has been cleared successfully.",
      });
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["/api/wordpress/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wordpress/pages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wordpress/categories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wordpress/tags"] });
    },
    onError: (error) => {
      toast({
        title: "Failed to clear cache",
        description: error instanceof Error ? error.message : "An unknown error occurred",
        variant: "destructive",
      });
    },
  });

  // Test connection
  const testConnection = async () => {
    if (!testUrl) {
      setTestResult({
        success: false,
        message: "Please enter a WordPress URL to test",
      });
      return;
    }

    setIsTestingConnection(true);
    setTestResult(null);

    try {
      const response = await fetch("/api/wordpress/test-connection", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: testUrl }),
      });
      const result = await response.json();
      setTestResult(result);
    } catch (error) {
      setTestResult({
        success: false,
        message: error instanceof Error ? error.message : "Failed to test connection",
      });
    } finally {
      setIsTestingConnection(false);
    }
  };

  // Form submission handler
  const onSubmit = (data: FormData) => {
    saveConfigMutation.mutate(data);
  };
  
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            Loading WordPress Configuration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-10 w-full animate-pulse bg-muted rounded-md" />
            <div className="h-10 w-full animate-pulse bg-muted rounded-md" />
            <div className="h-10 w-full animate-pulse bg-muted rounded-md" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Failed to load WordPress configuration. Please check your permissions or try again later.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>WordPress Integration Settings</CardTitle>
        <CardDescription>
          Configure the integration with your WordPress site to display content within OurCasts
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>WordPress URL</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="https://your-wordpress-site.com" 
                          {...field} 
                          onChange={(e) => {
                            field.onChange(e);
                            setTestUrl(e.target.value);
                          }}
                        />
                      </FormControl>
                      <FormDescription>
                        The root URL of your WordPress site
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex items-end">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={testConnection} 
                    disabled={isTestingConnection || !testUrl}
                    className="mb-2"
                  >
                    {isTestingConnection ? 
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : 
                      null
                    }
                    Test Connection
                  </Button>
                </div>
              </div>

              {testResult && (
                <Alert variant={testResult.success ? "default" : "destructive"}>
                  {testResult.success ? 
                    <CheckCircle className="h-4 w-4" /> : 
                    <XCircle className="h-4 w-4" />
                  }
                  <AlertTitle>
                    {testResult.success ? "Connection Successful" : "Connection Failed"}
                  </AlertTitle>
                  <AlertDescription>{testResult.message}</AlertDescription>
                </Alert>
              )}

              <Separator className="my-4" />

              <FormField
                control={form.control}
                name="apiPath"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>API Path</FormLabel>
                    <FormControl>
                      <Input placeholder="/wp-json/wp/v2" {...field} />
                    </FormControl>
                    <FormDescription>
                      Path to WordPress REST API (default: /wp-json/wp/v2)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="featuredImageSize"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Featured Image Size</FormLabel>
                      <FormControl>
                        <Input placeholder="large" {...field} />
                      </FormControl>
                      <FormDescription>
                        Preferred image size (default: large)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="cacheTTL"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cache Duration (seconds)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="0" 
                          max="86400" 
                          placeholder="3600" 
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        How long to cache content (default: 3600 seconds)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="excludedCategories"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Excluded Categories IDs</FormLabel>
                    <FormControl>
                      <Input placeholder="1,2,3" {...field} />
                    </FormControl>
                    <FormDescription>
                      Comma-separated list of category IDs to exclude from the blog
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="enableCaching"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Enable Caching</FormLabel>
                      <FormDescription>
                        Cache WordPress content to improve performance
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2 sm:justify-between">
              <Button 
                type="submit" 
                disabled={saveConfigMutation.isPending}
                className="w-full sm:w-auto"
              >
                {saveConfigMutation.isPending && 
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                }
                Save Configuration
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => clearCacheMutation.mutate()}
                disabled={clearCacheMutation.isPending || !config?.enableCaching}
                className="w-full sm:w-auto"
              >
                {clearCacheMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Clear Cache
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
      <CardFooter className="flex flex-col items-start">
        <div className="text-sm text-muted-foreground">
          <p className="mb-2">Status: {config?.url ? 
            <Badge variant="outline" className="ml-1">Connected</Badge> : 
            <Badge variant="outline" className="bg-yellow-100 text-yellow-800 ml-1">Not Connected</Badge>
          }</p>
          {config?.url && (
            <p className="text-xs">Connected to: {config.url}</p>
          )}
        </div>
      </CardFooter>
    </Card>
  );
};

export default WordPressConfig;