import React from 'react';
import { Helmet } from 'react-helmet-async';
import NewDashboard from '@/components/admin/NewDashboard';
import AdminPageLoader from '@/components/admin/AdminPageLoader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link } from 'wouter';

/**
 * Featured Casts Management Page for the new admin dashboard
 * Simple version with a link to the original admin page
 */
const FeaturedCastsPage: React.FC = () => {
  return (
    <NewDashboard>
      <Helmet>
        <title>Featured Casts | Admin</title>
      </Helmet>
      
      <div className="container mx-auto py-6">
        <div className="flex flex-col gap-6">
          {/* Page Header */}
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold">Featured Casts</h1>
              <p className="text-muted-foreground">
                Manage which casts are featured on the homepage
              </p>
            </div>
          </div>
          
          {/* Featured Casts Management Tabs */}
          <AdminPageLoader
            isLoading={false}
            loadingMessage="Loading featured casts data..."
          >
            <Card>
              <CardHeader>
                <CardTitle>Featured Casts Management</CardTitle>
                <CardDescription>
                  Manage which casts appear in the featured section on the homepage
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-col items-center justify-center p-8 space-y-4 border rounded-md bg-muted/10">
                  <p className="text-center text-muted-foreground">
                    The featured casts management interface is currently being migrated to the new dashboard.
                  </p>
                  <p className="text-center text-muted-foreground">
                    In the meantime, you can use the existing admin interface.
                  </p>
                  <Button asChild>
                    <Link href="/admin/featured-casts">Open Featured Casts Admin</Link>
                  </Button>
                </div>
                
                <div className="mt-8">
                  <h3 className="text-lg font-medium">Upcoming Features</h3>
                  <ul className="mt-2 space-y-2 list-disc pl-5">
                    <li>Drag-and-drop interface for reordering featured casts</li>
                    <li>Quick cast search to add new featured items</li>
                    <li>View and performance metrics for featured content</li>
                    <li>Automatic promotion settings for trending casts</li>
                    <li>Scheduled featured content rotation</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </AdminPageLoader>
        </div>
      </div>
    </NewDashboard>
  );
};

export default FeaturedCastsPage;