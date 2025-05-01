import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Loader2, Check, X, Globe, Clock, LinkIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ExclamationTriangleIcon } from '@radix-ui/react-icons';

interface WordPressConfig {
  url: string;
  cacheTTL: number;
  enableCaching: boolean;
  featuredImageSize: string;
  apiPath: string;
  excludedCategories: string;
}

export default function WordPressConfig() {
  const queryClient = useQueryClient();
  const [formState, setFormState] = useState<WordPressConfig>({
    url: '',
    cacheTTL: 3600,
    enableCaching: true,
    featuredImageSize: 'large',
    apiPath: '/wp-json/wp/v2',
    excludedCategories: '',
  });
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testError, setTestError] = useState<string | null>(null);

  const { data: config, isLoading } = useQuery({
    queryKey: ['/api/wordpress/config'],
    queryFn: async () => {
      const res = await fetch('/api/wordpress/config');
      if (!res.ok) {
        throw new Error('Failed to fetch WordPress configuration');
      }
      const data = await res.json();
      setFormState(data); // Update form state with fetched config
      return data;
    },
  });

  const updateConfigMutation = useMutation({
    mutationFn: async (updatedConfig: WordPressConfig) => {
      const res = await fetch('/api/wordpress/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedConfig),
      });

      if (!res.ok) {
        throw new Error('Failed to update WordPress configuration');
      }

      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wordpress/config'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wordpress/stats'] });
    },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      setFormState({
        ...formState,
        [name]: (e.target as HTMLInputElement).checked,
      });
    } else {
      setFormState({
        ...formState,
        [name]: value,
      });
    }
  };

  const handleSwitchChange = (name: string, checked: boolean) => {
    setFormState({
      ...formState,
      [name]: checked,
    });
  };

  const handleSliderChange = (value: number[]) => {
    setFormState({
      ...formState,
      cacheTTL: value[0],
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateConfigMutation.mutate(formState);
  };

  const handleTestConnection = async () => {
    setTestStatus('testing');
    setTestError(null);

    try {
      const res = await fetch('/api/wordpress/test-connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: formState.url, apiPath: formState.apiPath }),
      });

      const data = await res.json();

      if (res.ok) {
        setTestStatus('success');
      } else {
        setTestStatus('error');
        setTestError(data.message || 'Connection test failed');
      }
    } catch (error) {
      setTestStatus('error');
      setTestError(error instanceof Error ? error.message : 'Unknown error occurred');
    }

    // Auto-reset status after 5 seconds
    setTimeout(() => {
      if (testStatus !== 'idle') {
        setTestStatus('idle');
        setTestError(null);
      }
    }, 5000);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const formatTTL = (seconds: number) => {
    if (seconds < 60) {
      return `${seconds} seconds`;
    } else if (seconds < 3600) {
      return `${Math.floor(seconds / 60)} minutes`;
    } else if (seconds < 86400) {
      return `${Math.floor(seconds / 3600)} hours`;
    } else {
      return `${Math.floor(seconds / 86400)} days`;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>WordPress Configuration</CardTitle>
        <CardDescription>
          Configure WordPress API connection and caching settings
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          {updateConfigMutation.isError && (
            <Alert variant="warning" className="mb-4">
              <ExclamationTriangleIcon className="h-4 w-4" />
              <AlertTitle>Failed to save configuration</AlertTitle>
              <AlertDescription>
                {updateConfigMutation.error instanceof Error
                  ? updateConfigMutation.error.message
                  : 'An unknown error occurred'}
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="url" className="flex items-center">
              <Globe className="h-4 w-4 mr-2" /> WordPress Site URL
            </Label>
            <div className="flex space-x-2">
              <Input
                id="url"
                name="url"
                placeholder="https://your-wordpress-site.com"
                value={formState.url}
                onChange={handleInputChange}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTestConnection}
                disabled={testStatus === 'testing'}
              >
                {testStatus === 'idle' && 'Test Connection'}
                {testStatus === 'testing' && (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Testing...
                  </>
                )}
                {testStatus === 'success' && (
                  <>
                    <Check className="h-4 w-4 mr-2 text-green-500" /> Connected
                  </>
                )}
                {testStatus === 'error' && (
                  <>
                    <X className="h-4 w-4 mr-2 text-red-500" /> Failed
                  </>
                )}
              </Button>
            </div>
            {testStatus === 'error' && testError && (
              <p className="text-sm text-red-500 mt-1">{testError}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="apiPath" className="flex items-center">
              <LinkIcon className="h-4 w-4 mr-2" /> API Path
            </Label>
            <Input
              id="apiPath"
              name="apiPath"
              placeholder="/wp-json/wp/v2"
              value={formState.apiPath}
              onChange={handleInputChange}
            />
            <p className="text-xs text-muted-foreground">
              Default WordPress REST API path is /wp-json/wp/v2
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="cacheTTL" className="flex items-center">
                <Clock className="h-4 w-4 mr-2" /> Cache Duration (TTL)
              </Label>
              <span className="text-sm font-medium">
                {formatTTL(formState.cacheTTL)}
              </span>
            </div>
            <Slider
              id="cacheTTL"
              min={60}
              max={86400}
              step={60}
              value={[formState.cacheTTL]}
              onValueChange={handleSliderChange}
              disabled={!formState.enableCaching}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>1 minute</span>
              <span>1 hour</span>
              <span>1 day</span>
            </div>
          </div>

          <div className="flex items-center justify-between space-x-2">
            <Label htmlFor="enableCaching" className="cursor-pointer">
              Enable Content Caching
            </Label>
            <Switch
              id="enableCaching"
              name="enableCaching"
              checked={formState.enableCaching}
              onCheckedChange={(checked) =>
                handleSwitchChange('enableCaching', checked)
              }
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="featuredImageSize">Featured Image Size</Label>
            <select
              id="featuredImageSize"
              name="featuredImageSize"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              value={formState.featuredImageSize}
              onChange={(e) =>
                setFormState({
                  ...formState,
                  featuredImageSize: e.target.value,
                })
              }
            >
              <option value="thumbnail">Thumbnail</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
              <option value="full">Full Size</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="excludedCategories">
              Excluded Category IDs (comma separated)
            </Label>
            <Input
              id="excludedCategories"
              name="excludedCategories"
              placeholder="1,2,3"
              value={formState.excludedCategories}
              onChange={handleInputChange}
            />
            <p className="text-xs text-muted-foreground">
              Posts in these categories will not be included in API responses
            </p>
          </div>
        </CardContent>

        <CardFooter className="flex justify-between border-t pt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => setFormState(config || formState)}
          >
            Reset
          </Button>
          <Button
            type="submit"
            disabled={updateConfigMutation.isPending}
            className="min-w-[120px]"
          >
            {updateConfigMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              'Save Changes'
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}