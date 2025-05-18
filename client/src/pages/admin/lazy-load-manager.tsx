import React, { useState } from 'react';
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
  '/admin/merchandise-sources': true,
  '/admin/users': true,
  '/admin/dashboard': true,
};

export default function LazyLoadManagerPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [customPath, setCustomPath] = useState('');
  
  // Initialize page settings with default values
  const [pageSettings, setPageSettings] = useState(() => {
    const settings: Record<string, boolean> = {};
    
    ADMIN_PAGES.forEach(page => {
      if (Object.prototype.hasOwnProperty.call(LOCAL_NEVER_LAZY, page.path)) {
        settings[page.path] = false;
      } else if (Object.prototype.hasOwnProperty.call(LOCAL_LAZY_LOAD, page.path)) {
        settings[page.path] = true;
      } else if (page.path.startsWith('/admin/')) {
        settings[page.path] = true;
      } else {
        settings[page.path] = false;
      }
    });
    
    return settings;
  });

  // Handle toggling a page's lazy load setting
  const handleToggle = (path: string, enabled: boolean) => {
    // Update the local state
    setPageSettings(prev => ({
      ...prev,
      [path]: enabled
    }));
    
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