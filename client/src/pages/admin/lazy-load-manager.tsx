import React, { useState, useEffect } from 'react';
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
import { 
  getLazyLoadConfig, 
  updateLazyLoadConfig,
  shouldLazyLoad 
} from '@/utils/lazy-load-manager';

// Define the admin pages for the application
const ADMIN_PAGES = [
  { path: '/admin/dashboard', name: 'Dashboard' },
  { path: '/admin/users', name: 'User Management' },
  { path: '/admin/creators', name: 'Creators Management' },
  { path: '/admin/media', name: 'Media Gallery' },
  { path: '/admin/categories', name: 'Categories' },
  { path: '/admin/casts', name: 'Casts Management' },
  { path: '/admin/merchandise-sources', name: 'Merchandise Sources' },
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

export default function LazyLoadManagerPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [pageSettings, setPageSettings] = useState<Record<string, boolean>>({});
  const [customPath, setCustomPath] = useState('');

  // Load current lazy load configuration on component mount with loading state
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    const loadConfiguration = async () => {
      try {
        setIsLoading(true);
        const config = getLazyLoadConfig();
        
        const initialSettings: Record<string, boolean> = {};
        
        // Initialize settings for all admin pages
        ADMIN_PAGES.forEach(page => {
          initialSettings[page.path] = shouldLazyLoad(page.path);
        });
        
        setPageSettings(initialSettings);
        setIsLoading(false);
      } catch (err) {
        console.error('Error loading lazy load configuration:', err);
        setError(err instanceof Error ? err : new Error('Failed to load configuration'));
        setIsLoading(false);
        toast({
          title: 'Error',
          description: 'Failed to load lazy load configuration',
          variant: 'destructive'
        });
      }
    };
    
    loadConfiguration();
  }, [toast]);

  // Handle toggling a page's lazy load setting
  const handleToggle = (path: string, enabled: boolean) => {
    // Update the local state
    setPageSettings(prev => ({
      ...prev,
      [path]: enabled
    }));
    
    // Update the lazy load configuration
    updateLazyLoadConfig(path, enabled);
    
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
    
    // Add the path to the settings
    setPageSettings(prev => ({
      ...prev,
      [formattedPath]: true
    }));
    
    // Update the configuration
    updateLazyLoadConfig(formattedPath, true);
    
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
        
        {isLoading ? (
          // Loading state - centered spinner
          <div className="flex items-center justify-center py-10">
            <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent"></div>
          </div>
        ) : error ? (
          <div className="bg-destructive/10 p-4 rounded-md text-destructive mb-6">
            {error.message || 'An error occurred loading settings'}
          </div>
        ) : (
          <>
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
                <Button onClick={handleAddCustomPath} disabled={!customPath}>
                  Add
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
                            checked={pageSettings[page.path] || false}
                            onCheckedChange={(checked) => handleToggle(page.path, checked)}
                          />
                          <Label htmlFor={`switch-${page.path}`}>
                            {pageSettings[page.path] ? 'On' : 'Off'}
                          </Label>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  {/* Show custom paths if any */}
                  {Object.keys(pageSettings)
                    .filter(path => !ADMIN_PAGES.some(page => page.path === path))
                    .length > 0 && (
                      <>
                        <Separator className="my-4" />
                        <h3 className="text-lg font-semibold mb-2">Custom Paths</h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {Object.keys(pageSettings)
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
                                    checked={pageSettings[path] || false}
                                    onCheckedChange={(checked) => handleToggle(path, checked)}
                                  />
                                  <Label htmlFor={`switch-${path}`}>
                                    {pageSettings[path] ? 'On' : 'Off'}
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
          </>
        )}
        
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