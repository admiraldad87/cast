import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/layouts/AdminLayout';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Loader2, AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// Define the admin pages for the application
const ADMIN_PAGES = [
  { path: '/admin/dashboard', name: 'Dashboard' },
  { path: '/admin/users', name: 'User Management' },
  { path: '/admin/creators', name: 'Creators Management' },
  { path: '/admin/media', name: 'Media Gallery' },
  { path: '/admin/categories', name: 'Categories' },
  { path: '/admin/casts', name: 'Casts Management' },
  { path: '/admin/merchandise-sources', name: 'Merchandise Sources' },
  { path: '/admin/merchandise-sources-simple', name: 'Merchandise Sources (Simple)' },
  { path: '/admin/themes', name: 'Themes' },
  { path: '/admin/lures', name: 'Lures Management' },
  { path: '/admin/site-settings', name: 'Site Settings' },
  { path: '/admin/creeks', name: 'Creek Management' },
  { path: '/admin/email', name: 'Email Management' },
  { path: '/admin/site-notifications', name: 'Site Notifications' },
  { path: '/admin/roadmap', name: 'Roadmap' },
  { path: '/admin/achievements', name: 'Achievements' },
  { path: '/admin/pages', name: 'CMS Pages' },
];

// Simple local implementation of lazy load settings
// In a real app, this would be persisted to a database
const LOCAL_LAZY_LOAD: Record<string, boolean> = {
  '/admin/themes': true,
  '/admin/media': true,
  '/admin/achievements': true,
  '/admin/email': true,
  '/admin/site-settings': true,
  '/admin/stats': true,
};

const LOCAL_NEVER_LAZY: Record<string, boolean> = {
  '/admin/merchandise-sources': false,
  '/admin/merchandise-sources-simple': false,
  '/admin/users': false,
  '/admin/dashboard': false,
};

// This type represents a lazy load setting for a page
interface LazyLoadSetting {
  path: string;
  enabled: boolean;
}

// Function to simulate fetching settings from an API
const fetchLazyLoadSettings = async (): Promise<Record<string, boolean>> => {
  // Simulate API delay (shorter than normal to avoid loading issues)
  await new Promise((resolve) => setTimeout(resolve, 300));
  
  // Combine predefined settings
  const settings: Record<string, boolean> = {};
  
  ADMIN_PAGES.forEach(page => {
    if (Object.prototype.hasOwnProperty.call(LOCAL_NEVER_LAZY, page.path)) {
      settings[page.path] = LOCAL_NEVER_LAZY[page.path];
    } else if (Object.prototype.hasOwnProperty.call(LOCAL_LAZY_LOAD, page.path)) {
      settings[page.path] = LOCAL_LAZY_LOAD[page.path];
    } else if (page.path.startsWith('/admin/')) {
      settings[page.path] = true;
    } else {
      settings[page.path] = false;
    }
  });
  
  return settings;
};

// Function to simulate updating a setting
const updateSetting = async (path: string, enabled: boolean): Promise<void> => {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 200));
  
  // In a real application, this would update the database
  console.log(`Updated setting for ${path} to ${enabled ? 'enabled' : 'disabled'}`);
  
  // Return success
  return;
};

export default function LazyLoadManagerPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [customPath, setCustomPath] = useState('');
  const queryClient = useQueryClient();
  
  // Use React Query to fetch settings
  const { 
    data: pageSettings, 
    isLoading, 
    isError, 
    error 
  } = useQuery({
    queryKey: ['lazyLoadSettings'],
    queryFn: fetchLazyLoadSettings,
    staleTime: 60000, // Cache for 1 minute
  });
  
  // Set up the mutation for updating settings
  const updateSettingMutation = useMutation({
    mutationFn: ({ path, enabled }: LazyLoadSetting) => updateSetting(path, enabled),
    onSuccess: () => {
      // Invalidate the settings query to refetch data
      queryClient.invalidateQueries({ queryKey: ['lazyLoadSettings'] });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update setting: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    }
  });

  // Handle toggling a page's lazy load setting
  const handleToggle = (path: string, enabled: boolean) => {
    // Update via mutation
    updateSettingMutation.mutate({ path, enabled });
    
    // Show toast notification
    toast({
      title: enabled ? 'Lazy Loading Enabled' : 'Lazy Loading Disabled',
      description: `${path} will ${enabled ? 'now' : 'no longer'} use lazy loading.`,
    });
  };

  // Handle adding a custom path
  const handleAddCustomPath = () => {
    if (!customPath) return;
    
    // Ensure path starts with a slash
    const formattedPath = customPath.startsWith('/') ? customPath : `/${customPath}`;
    
    // Update via mutation 
    updateSettingMutation.mutate({ path: formattedPath, enabled: true });
    
    // Clear the input
    setCustomPath('');
    
    // Show toast notification
    toast({
      title: 'Path Added',
      description: `${formattedPath} has been added with lazy loading enabled.`,
    });
  };

  // Filter pages based on search term
  const filteredPages = ADMIN_PAGES.filter(page => 
    page.name.toLowerCase().includes(search.toLowerCase()) || 
    page.path.toLowerCase().includes(search.toLowerCase())
  );

  // If there's an error and no settings data, use empty object to prevent errors
  const settings = pageSettings || {};

  if (isLoading) {
    return (
      <AdminLayout>
        <Helmet>
          <title>Lazy Loading Manager | Admin</title>
        </Helmet>
        <div className="container mx-auto p-6">
          <h1 className="text-3xl font-bold mb-4">Lazy Loading Manager</h1>
          <div className="flex justify-center items-center p-12">
            <Loader2 className="h-8 w-8 animate-spin mr-2" />
            <span>Loading lazy load settings...</span>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Helmet>
        <title>Lazy Loading Manager | Admin</title>
      </Helmet>
      
      <div className="container mx-auto p-6">
        <h1 className="text-3xl font-bold mb-4">Lazy Loading Manager</h1>
        <p className="text-muted-foreground mb-6">
          Optimize performance by choosing which pages use lazy loading. Lazy loaded pages may show a brief loading spinner but reduce initial load time.
        </p>
        
        {isError && (
          <Alert variant="destructive" className="mb-6">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error loading settings</AlertTitle>
            <AlertDescription>
              {error instanceof Error ? error.message : "An unknown error occurred. Using default settings."}
            </AlertDescription>
          </Alert>
        )}
        
        <div className="flex items-center space-x-4 mb-6">
          <Input
            placeholder="Search pages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          
          <div className="flex items-center space-x-2">
            <Input
              placeholder="Add custom path (e.g. /admin/custom)"
              value={customPath}
              onChange={(e) => setCustomPath(e.target.value)}
              className="w-64"
            />
            <Button onClick={handleAddCustomPath} disabled={!customPath || updateSettingMutation.isPending}>
              {updateSettingMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : 'Add'}
            </Button>
          </div>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Page Lazy Loading Settings</CardTitle>
            <CardDescription>
              Enable or disable lazy loading for specific pages. When enabled, pages will load on demand.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredPages.map(page => (
                  <div 
                    key={page.path} 
                    className="flex items-center justify-between p-3 border rounded-md"
                  >
                    <div>
                      <p className="font-medium">{page.name}</p>
                      <p className="text-sm text-muted-foreground">{page.path}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id={`switch-${page.path}`}
                        checked={settings[page.path] || false}
                        onCheckedChange={(checked) => handleToggle(page.path, checked)}
                        disabled={updateSettingMutation.isPending}
                      />
                      <Label htmlFor={`switch-${page.path}`}>
                        {settings[page.path] ? 'On' : 'Off'}
                      </Label>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Show custom paths if any */}
              {Object.keys(settings)
                .filter(path => !ADMIN_PAGES.some(page => page.path === path))
                .length > 0 && (
                  <>
                    <Separator className="my-4" />
                    <h3 className="text-lg font-semibold mb-2">Custom Paths</h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.keys(settings)
                        .filter(path => !ADMIN_PAGES.some(page => page.path === path))
                        .map(path => (
                          <div 
                            key={path} 
                            className="flex items-center justify-between p-3 border rounded-md"
                          >
                            <p className="font-medium">{path}</p>
                            <div className="flex items-center space-x-2">
                              <Switch
                                id={`switch-${path}`}
                                checked={settings[path] || false}
                                onCheckedChange={(checked) => handleToggle(path, checked)}
                                disabled={updateSettingMutation.isPending}
                              />
                              <Label htmlFor={`switch-${path}`}>
                                {settings[path] ? 'On' : 'Off'}
                              </Label>
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  </>
                )
              }
            </div>
          </CardContent>
        </Card>
        
        <div className="mt-6 p-4 bg-muted rounded-md">
          <h3 className="text-lg font-semibold mb-2">How Lazy Loading Works</h3>
          <ul className="list-disc list-inside space-y-2">
            <li>Lazy loading defers loading page components until they are needed.</li>
            <li>This reduces the initial bundle size and improves initial loading time.</li>
            <li>Pages that use lazy loading may show a brief loading spinner when first accessed.</li>
            <li>Critical pages should have lazy loading disabled for immediate access.</li>
            <li>Changes made here take effect immediately but require a page refresh to see them.</li>
          </ul>
        </div>
      </div>
    </AdminLayout>
  );
}