import React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ExclamationTriangleIcon, CheckCircledIcon } from '@radix-ui/react-icons';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// Schema for WordPress configuration
const wordpressConfigSchema = z.object({
  siteUrl: z.string().url({ message: "Please enter a valid WordPress site URL" }).min(1, { message: "WordPress site URL is required" }),
  apiPath: z.string().default('/wp-json/wp/v2'),
  apiKey: z.string().optional(),
  cacheDuration: z.coerce.number().min(0).default(300),
  categories: z.array(z.number()).optional(),
  tags: z.array(z.number()).optional(),
  customEndpoints: z.array(z.string()).optional(),
});

type WordpressConfigFormValues = z.infer<typeof wordpressConfigSchema>;

export default function WordPressConfig() {
  const { toast } = useToast();
  
  // Get current configuration
  const { data: currentConfig, isLoading } = useQuery({
    queryKey: ['/api/wordpress/config'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/wordpress/config');
      if (!res.ok) {
        throw new Error('Failed to fetch WordPress configuration');
      }
      return await res.json();
    }
  });

  // Form setup
  const form = useForm<WordpressConfigFormValues>({
    resolver: zodResolver(wordpressConfigSchema),
    defaultValues: {
      siteUrl: '',
      apiPath: '/wp-json/wp/v2',
      apiKey: '',
      cacheDuration: 300,
      categories: [],
      tags: [],
      customEndpoints: [],
    },
  });

  // Update form when data is loaded
  React.useEffect(() => {
    if (currentConfig) {
      form.reset({
        siteUrl: currentConfig.siteUrl || '',
        apiPath: currentConfig.apiPath || '/wp-json/wp/v2',
        apiKey: currentConfig.apiKey || '',
        cacheDuration: currentConfig.cacheDuration || 300,
        categories: currentConfig.categories || [],
        tags: currentConfig.tags || [],
        customEndpoints: currentConfig.customEndpoints || [],
      });
    }
  }, [currentConfig, form]);

  // Update configuration mutation
  const updateConfigMutation = useMutation({
    mutationFn: async (values: WordpressConfigFormValues) => {
      const res = await apiRequest('POST', '/api/wordpress/config', values);
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to update WordPress configuration');
      }
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: 'Configuration Updated',
        description: 'WordPress configuration has been successfully updated.',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/wordpress/config'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wordpress/stats'] });
    },
    onError: (error) => {
      toast({
        title: 'Update Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred.',
        variant: 'destructive',
      });
    }
  });

  // Test connection mutation
  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/wordpress/test-connection');
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to connect to WordPress');
      }
      return await res.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Connection Successful',
        description: `Connected to WordPress. Found ${data.posts} posts and ${data.pages} pages.`,
      });
    },
    onError: (error) => {
      toast({
        title: 'Connection Failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred.',
        variant: 'destructive',
      });
    }
  });

  // Form submission handler
  const onSubmit = (values: WordpressConfigFormValues) => {
    updateConfigMutation.mutate(values);
  };

  // Test connection handler
  const testConnection = () => {
    testConnectionMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {currentConfig && !currentConfig.siteUrl && (
        <Alert variant="warning">
          <ExclamationTriangleIcon className="h-4 w-4" />
          <AlertTitle>WordPress Not Configured</AlertTitle>
          <AlertDescription>
            WordPress integration is not fully configured. Please add your WordPress site URL below.
          </AlertDescription>
        </Alert>
      )}

      {currentConfig && currentConfig.siteUrl && (
        <Alert variant="default" className="bg-primary/10 border-primary/20">
          <CheckCircledIcon className="h-4 w-4 text-primary" />
          <AlertTitle>WordPress Configuration</AlertTitle>
          <AlertDescription>
            WordPress integration is configured with site: {currentConfig.siteUrl}
          </AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="siteUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>WordPress Site URL</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://your-wordpress-site.com"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    The base URL of your WordPress site
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="apiPath"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>API Path</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="/wp-json/wp/v2"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    WordPress REST API path (default: /wp-json/wp/v2)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="apiKey"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>API Key (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="WordPress API Key"
                      type="password"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    API key for authenticated requests (if your site requires it)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="cacheDuration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cache Duration (seconds)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number"
                      min={0}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    How long to cache WordPress content (in seconds)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex gap-4">
            <Button 
              type="submit" 
              disabled={updateConfigMutation.isPending}
              className="w-full md:w-auto"
            >
              {updateConfigMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Save Configuration
            </Button>

            <Button 
              type="button"
              variant="outline" 
              onClick={testConnection}
              disabled={testConnectionMutation.isPending || !form.getValues().siteUrl}
              className="w-full md:w-auto"
            >
              {testConnectionMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Test Connection
            </Button>
          </div>
        </form>
      </Form>

      <Card className="mt-6">
        <CardContent className="pt-6">
          <div className="text-sm text-muted-foreground space-y-2">
            <h3 className="text-foreground font-medium">How WordPress Integration Works</h3>
            <p>
              The WordPress integration uses your WordPress site's REST API to fetch content and display it on your OurCasts site.
              Content is transformed to match your site's styling and layout while preserving all your WordPress content.
            </p>
            <p>
              Content is cached for the duration specified to improve performance. You can manually clear the cache or sync content at any time.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}