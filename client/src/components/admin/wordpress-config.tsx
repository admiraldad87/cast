import React, { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage,
  FormDescription
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const configSchema = z.object({
  url: z.string().url({ message: "Please enter a valid WordPress URL" }),
  apiPath: z.string().startsWith('/', { message: "Path must start with /" }),
  cacheTTL: z.coerce.number().int().min(60, { message: "Minimum cache TTL is 60 seconds" }),
  enableCaching: z.boolean(),
  featuredImageSize: z.string(),
  excludedCategories: z.string(),
});

type WordPressConfigFormValues = z.infer<typeof configSchema>;

const WordPressConfig = () => {
  const { toast } = useToast();
  const [connectionStatus, setConnectionStatus] = useState<{
    status: 'idle' | 'testing' | 'success' | 'error';
    message: string;
  }>({
    status: 'idle',
    message: '',
  });
  
  const { data: config, isLoading, error } = useQuery({
    queryKey: ['/api/wordpress/config'],
    queryFn: async () => {
      const response = await fetch('/api/wordpress/config');
      if (!response.ok) {
        throw new Error('Failed to fetch WordPress configuration');
      }
      return response.json();
    },
  });
  
  const updateConfig = useMutation({
    mutationFn: async (values: WordPressConfigFormValues) => {
      const response = await fetch('/api/wordpress/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update WordPress configuration');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'WordPress configuration updated successfully',
        variant: 'default',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update configuration',
        variant: 'destructive',
      });
    },
  });
  
  const testConnection = useMutation({
    mutationFn: async (url: string) => {
      setConnectionStatus({
        status: 'testing',
        message: 'Testing connection...',
      });
      
      const response = await fetch('/api/wordpress/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to test connection');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      setConnectionStatus({
        status: data.success ? 'success' : 'error',
        message: data.message,
      });
    },
    onError: (error) => {
      setConnectionStatus({
        status: 'error',
        message: error instanceof Error ? error.message : 'Failed to test connection',
      });
    },
  });
  
  const form = useForm<WordPressConfigFormValues>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      url: '',
      apiPath: '/wp-json/wp/v2',
      cacheTTL: 3600,
      enableCaching: true,
      featuredImageSize: 'large',
      excludedCategories: '',
    },
  });
  
  // Update form values when config is fetched
  useEffect(() => {
    if (config) {
      form.reset({
        url: config.url || '',
        apiPath: config.apiPath || '/wp-json/wp/v2',
        cacheTTL: config.cacheTTL || 3600,
        enableCaching: config.enableCaching !== false,
        featuredImageSize: config.featuredImageSize || 'large',
        excludedCategories: config.excludedCategories || '',
      });
    }
  }, [config, form]);
  
  const onSubmit = (values: WordPressConfigFormValues) => {
    updateConfig.mutate(values);
  };
  
  const handleTestConnection = () => {
    const url = form.getValues('url');
    if (!url) {
      setConnectionStatus({
        status: 'error',
        message: 'Please enter a WordPress URL',
      });
      return;
    }
    
    testConnection.mutate(url);
  };
  
  if (isLoading) {
    return (
      <div className="flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          Failed to load WordPress configuration. Please try again later.
        </AlertDescription>
      </Alert>
    );
  }
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>WordPress URL</FormLabel>
              <div className="flex gap-2">
                <FormControl>
                  <Input placeholder="https://your-wordpress-site.com" {...field} />
                </FormControl>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={handleTestConnection}
                  disabled={testConnection.isPending}
                >
                  {testConnection.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Test
                </Button>
              </div>
              {connectionStatus.status !== 'idle' && (
                <div className="mt-2">
                  {connectionStatus.status === 'testing' && (
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {connectionStatus.message}
                    </div>
                  )}
                  {connectionStatus.status === 'success' && (
                    <div className="flex items-center text-sm text-green-600">
                      <CheckCircle className="mr-2 h-4 w-4" />
                      {connectionStatus.message}
                    </div>
                  )}
                  {connectionStatus.status === 'error' && (
                    <div className="flex items-center text-sm text-destructive">
                      <AlertCircle className="mr-2 h-4 w-4" />
                      {connectionStatus.message}
                    </div>
                  )}
                </div>
              )}
              <FormDescription>
                The URL of your WordPress site (e.g., https://example.com)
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
                <Input {...field} />
              </FormControl>
              <FormDescription>
                The path to the WordPress REST API (default: /wp-json/wp/v2)
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex flex-col md:flex-row gap-6">
          <FormField
            control={form.control}
            name="cacheTTL"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>Cache TTL (seconds)</FormLabel>
                <FormControl>
                  <Input type="number" min={60} {...field} />
                </FormControl>
                <FormDescription>
                  How long to cache content (3600 = 1 hour)
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="featuredImageSize"
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel>Featured Image Size</FormLabel>
                <Select 
                  onValueChange={field.onChange} 
                  defaultValue={field.value}
                  value={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select image size" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="thumbnail">Thumbnail</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                    <SelectItem value="full">Full</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  Size of featured images to retrieve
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
              <FormLabel>Excluded Categories</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormDescription>
                Category IDs to exclude, comma-separated (e.g., "1,4,10")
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
                  Cache WordPress content for better performance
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
        
        <div className="flex justify-end">
          <Button 
            type="submit" 
            disabled={updateConfig.isPending || form.formState.isSubmitting}
          >
            {updateConfig.isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Save Configuration
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default WordPressConfig;