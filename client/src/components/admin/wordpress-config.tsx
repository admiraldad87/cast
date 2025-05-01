import React from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from '@/hooks/use-toast';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Separator } from '@/components/ui/separator';
import { InfoCircledIcon } from '@radix-ui/react-icons';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const wordpressConfigSchema = z.object({
  wordpressUrl: z.string().url('Please enter a valid WordPress site URL'),
  apiKey: z.string().optional(),
  postsPerPage: z.number().min(1, 'At least 1 post per page').max(50, 'Maximum 50 posts per page'),
  cacheTime: z.number().min(60, 'Minimum cache time is 60 seconds'),
  useLocalImages: z.boolean().optional(),
  embedContent: z.boolean().optional(),
});

type WordpressConfigFormValues = z.infer<typeof wordpressConfigSchema>;

export default function WordPressConfig() {
  const { data: config, isLoading } = useQuery({
    queryKey: ['/api/wordpress/config'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/wordpress/config');
      return await response.json();
    },
  });

  const form = useForm<WordpressConfigFormValues>({
    resolver: zodResolver(wordpressConfigSchema),
    defaultValues: {
      wordpressUrl: '',
      apiKey: '',
      postsPerPage: 10,
      cacheTime: 600,
      useLocalImages: false,
      embedContent: true,
    },
  });

  React.useEffect(() => {
    if (config) {
      form.reset({
        wordpressUrl: config.wordpressUrl || '',
        apiKey: config.apiKey || '',
        postsPerPage: config.postsPerPage || 10,
        cacheTime: config.cacheTime || 600,
        useLocalImages: config.useLocalImages || false,
        embedContent: config.embedContent || true,
      });
    }
  }, [config, form]);

  const saveConfigMutation = useMutation({
    mutationFn: async (values: WordpressConfigFormValues) => {
      const response = await apiRequest('POST', '/api/wordpress/config', values);
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Configuration saved',
        description: 'WordPress configuration has been updated successfully.',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/wordpress/config'] });
    },
    onError: (error) => {
      toast({
        title: 'Failed to save configuration',
        description: error instanceof Error ? error.message : 'An unknown error occurred',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (values: WordpressConfigFormValues) => {
    saveConfigMutation.mutate(values);
  };

  const testConnectionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/wordpress/test-connection');
      return await response.json();
    },
    onSuccess: (data) => {
      toast({
        title: 'Connection successful',
        description: `Successfully connected to WordPress. Found ${data.posts} posts and ${data.pages} pages.`,
      });
    },
    onError: (error) => {
      toast({
        title: 'Connection failed',
        description: error instanceof Error ? error.message : 'An unknown error occurred',
        variant: 'destructive',
      });
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>WordPress Integration</CardTitle>
          <CardDescription>Loading configuration...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <Card>
          <CardHeader>
            <CardTitle>WordPress Integration</CardTitle>
            <CardDescription>
              Connect OurCasts to your WordPress site to manage content while maintaining site templating.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <FormField
              control={form.control}
              name="wordpressUrl"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-2">
                    <FormLabel>WordPress Site URL</FormLabel>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger>
                          <InfoCircledIcon className="h-4 w-4 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="max-w-xs">The base URL of your WordPress site (e.g., https://example.com)</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <FormControl>
                    <Input {...field} placeholder="https://your-wordpress-site.com" />
                  </FormControl>
                  <FormDescription>
                    Enter the full URL of your WordPress site
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="apiKey"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-2">
                    <FormLabel>API Key (Optional)</FormLabel>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger>
                          <InfoCircledIcon className="h-4 w-4 text-muted-foreground" />
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="max-w-xs">For WordPress sites with API authentication enabled</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <FormControl>
                    <Input {...field} placeholder="API Key (if required)" />
                  </FormControl>
                  <FormDescription>
                    Only needed if your WordPress REST API requires authentication
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="postsPerPage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Posts Per Page</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 10)}
                        value={field.value}
                      />
                    </FormControl>
                    <FormDescription>
                      Number of posts to fetch per page
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="cacheTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cache Duration (seconds)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 600)}
                        value={field.value}
                      />
                    </FormControl>
                    <FormDescription>
                      How long to cache WordPress content
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator className="my-4" />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="useLocalImages"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Cache Images Locally</FormLabel>
                      <FormDescription>
                        Download and serve WordPress images from OurCasts server
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="embedContent"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border rounded-md">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>Embed External Content</FormLabel>
                      <FormDescription>
                        Allow embedded content like YouTube videos in WordPress posts
                      </FormDescription>
                    </div>
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => testConnectionMutation.mutate()} 
              disabled={testConnectionMutation.isPending}
            >
              {testConnectionMutation.isPending ? 'Testing...' : 'Test Connection'}
            </Button>
            <Button type="submit" disabled={saveConfigMutation.isPending}>
              {saveConfigMutation.isPending ? 'Saving...' : 'Save Configuration'}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </Form>
  );
}