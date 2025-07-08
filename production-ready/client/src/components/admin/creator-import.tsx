import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient, apiRequest } from '@/lib/queryClient';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { AlertCircle, Check, Loader2, Youtube } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

// Form validation schema
const creatorImportSchema = z.object({
  youtubeInput: z.string().min(1, "YouTube channel URL, ID, or username is required"),
  numVideos: z.number().int().min(1).max(50).default(10)
});

type CreatorImportFormValues = z.infer<typeof creatorImportSchema>;

interface YouTubeChannelInfo {
  channelId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
}

interface ImportedCreator {
  id: number;
  username: string;
  creator_channel_name: string;
  avatarUrl?: string;
}

export default function CreatorImport() {
  const { toast } = useToast();
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [channelPreview, setChannelPreview] = useState<YouTubeChannelInfo | null>(null);

  // Form setup
  const form = useForm<CreatorImportFormValues>({
    resolver: zodResolver(creatorImportSchema),
    defaultValues: {
      youtubeInput: '',
      numVideos: 10
    }
  });

  // Channel preview query
  const { isLoading: isPreviewLoading, error: previewError } = useQuery({
    queryKey: ['/api/admin/creators/preview/youtube', previewUrl],
    queryFn: async () => {
      if (!previewUrl) return null;
      try {
        // Use apiRequest from queryClient which properly handles cookies for auth
        const res = await apiRequest(`/api/admin/creators/preview/youtube?url=${encodeURIComponent(previewUrl)}`);
        
        if (res.success && res.channelInfo) {
          setChannelPreview(res.channelInfo);
          return res.channelInfo;
        }
        
        if (!res.success) {
          console.error('Preview API error:', res.message);
          throw new Error(res.message || 'Failed to preview channel');
        }
        
        return null;
      } catch (error) {
        console.error('Failed to fetch channel preview:', error);
        throw error;
      }
    },
    enabled: !!previewUrl,
    retry: false
  });

  // Import mutation
  const importMutation = useMutation({
    mutationFn: async (values: CreatorImportFormValues) => {
      try {
        // Use modified apiRequest with correct signature
        const data = await apiRequest('/api/admin/creators/import/youtube', {
          method: 'POST',
          data: values
        });
        
        if (!data.success) {
          throw new Error(data.message || 'Failed to import creator');
        }
        
        return data.creator as ImportedCreator;
      } catch (error) {
        console.error('Import error:', error);
        throw error;
      }
    },
    onSuccess: (data) => {
      toast({
        title: 'Creator imported successfully',
        description: `Imported ${data.creator_channel_name} with ID ${data.id}`,
        variant: 'default',
      });
      
      // Reset form and states
      form.reset();
      setPreviewUrl('');
      setChannelPreview(null);
      
      // Invalidate creators list
      queryClient.invalidateQueries({ queryKey: ['/api/creators'] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to import creator',
        description: error.message,
        variant: 'destructive',
      });
    }
  });

  // Handle form submission
  const onSubmit = (values: CreatorImportFormValues) => {
    importMutation.mutate(values);
  };

  // Handle preview button click
  const handlePreview = () => {
    const url = form.getValues('youtubeInput');
    if (url) {
      setPreviewUrl(url);
    }
  };

  return (
    <div className="container max-w-4xl mx-auto py-6">
      <div className="flex flex-col space-y-6">
        <h1 className="text-3xl font-bold">Import YouTube Creator</h1>
        <p className="text-muted-foreground">
          Import content creators from YouTube. This will create an unclaimed creator profile 
          and import their recent videos as casts.
        </p>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>YouTube Creator Import</CardTitle>
                <CardDescription>
                  Enter a YouTube channel URL, username, or channel ID
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-end gap-4">
                  <div className="flex-1">
                    <FormField
                      control={form.control}
                      name="youtubeInput"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>YouTube Channel</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g. https://www.youtube.com/@channelname" 
                              {...field} 
                            />
                          </FormControl>
                          <FormDescription>
                            Enter a URL, @username, or channel ID
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={handlePreview}
                    disabled={isPreviewLoading || !form.getValues('youtubeInput')}
                  >
                    {isPreviewLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Loading...
                      </>
                    ) : (
                      'Preview'
                    )}
                  </Button>
                </div>

                <FormField
                  control={form.control}
                  name="numVideos"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of Videos to Import</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min={1} 
                          max={50} 
                          {...field}
                          onChange={e => field.onChange(parseInt(e.target.value))}
                        />
                      </FormControl>
                      <FormDescription>
                        Import between 1 and 50 most recent videos
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {previewError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>
                      Failed to load channel preview. Please check the URL and try again.
                    </AlertDescription>
                  </Alert>
                )}

                {channelPreview && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Youtube className="h-5 w-5 text-red-600" />
                        Channel Preview
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex gap-4">
                        <Avatar className="h-16 w-16">
                          <AvatarImage src={channelPreview.thumbnailUrl} alt={channelPreview.title} />
                          <AvatarFallback>{channelPreview.title.substring(0, 2)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <h3 className="text-lg font-bold">{channelPreview.title}</h3>
                          <div className="flex gap-2 mt-1">
                            <Badge variant="outline">{channelPreview.subscriberCount.toLocaleString()} subscribers</Badge>
                            <Badge variant="outline">{channelPreview.videoCount.toLocaleString()} videos</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                            {channelPreview.description}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
              <Separator />
              <CardFooter className="flex justify-between pt-4">
                <Button 
                  type="reset" 
                  variant="outline" 
                  onClick={() => {
                    form.reset();
                    setPreviewUrl('');
                    setChannelPreview(null);
                  }}
                >
                  Reset
                </Button>
                <Button 
                  type="submit" 
                  disabled={importMutation.isPending || !channelPreview}
                >
                  {importMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Import Creator
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </Form>

        {importMutation.isSuccess && (
          <Alert className="mt-4">
            <Check className="h-4 w-4" />
            <AlertTitle>Success!</AlertTitle>
            <AlertDescription>
              Creator imported successfully. Videos are now being imported as casts.
            </AlertDescription>
          </Alert>
        )}
      </div>
    </div>
  );
}