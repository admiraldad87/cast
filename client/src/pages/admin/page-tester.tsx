import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

// Define all the admin page routes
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
  { path: '/admin/lazy-load-manager', name: 'Lazy Load Manager' },
  { path: '/admin/lazy-load-fix', name: 'Lazy Load Manager (Fixed)' },
  { path: '/admin/seo-manager', name: 'SEO Manager' },
  { path: '/admin/tutorial-management', name: 'Tutorial Management' },
  { path: '/admin/featured-casts', name: 'Featured Casts' },
  { path: '/admin/creator-types', name: 'Creator Types' },
  { path: '/admin/creator-levels', name: 'Creator Levels' },
  { path: '/admin/tackle-sources', name: 'Tackle Sources' },
  { path: '/admin/theme-manager', name: 'Theme Manager' },
  { path: '/admin/theme-management', name: 'Theme Management' },
  { path: '/admin/menu', name: 'Menu Management' },
  { path: '/admin/tournaments', name: 'Tournaments' },
  { path: '/admin/creek-import', name: 'Creek Import' },
  { path: '/admin/creator-import', name: 'Creator Import' },
  { path: '/admin/permissions', name: 'Permissions' },
  { path: '/admin/email-diagnostics', name: 'Email Diagnostics' },
  { path: '/admin/bass-coins', name: 'Bass Coins' },
  { path: '/admin/awards', name: 'Awards' },
  { path: '/admin/verification-requests', name: 'Verification Requests' },
  { path: '/admin/blog-categories', name: 'Blog Categories' },
  { path: '/admin/template', name: 'Template' }
];

export default function PageTesterPage() {
  // Function to handle page navigation
  const navigateToPage = (path: string) => {
    window.location.href = path;
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <Helmet>
        <title>Admin Page Tester</title>
      </Helmet>
      
      <div className="container mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Admin Page Tester</h1>
          <p className="text-muted-foreground">
            Click on any page to test it directly. Use this to identify which pages have loading spinner issues.
          </p>
        </header>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ADMIN_PAGES.map((page) => (
            <Card key={page.path} className="overflow-hidden">
              <CardHeader className="p-4">
                <CardTitle className="text-lg">{page.name}</CardTitle>
                <CardDescription className="text-xs truncate">{page.path}</CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <a 
                  href={page.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  <Button 
                    variant="outline" 
                    className="w-full"
                  >
                    Test Page
                  </Button>
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
        
        <div className="mt-8 p-4 bg-muted rounded-md">
          <h3 className="text-lg font-semibold mb-2">Testing Instructions</h3>
          <ol className="list-decimal list-inside space-y-2">
            <li>Click on a page to test it directly.</li>
            <li>Watch for loading spinners that don't disappear.</li>
            <li>Make a note of which pages work correctly and which have issues.</li>
            <li>This will help us identify patterns in the problematic pages.</li>
            <li>Return to this page using your browser's back button.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}