import React from 'react';
import { Helmet } from 'react-helmet';
import AdminLayout from '@/components/admin/layout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CreekBaselineRecalculation from '@/components/admin/creek-baseline-recalculation';
import { Link } from 'wouter';
import { DatabaseIcon, UploadIcon, Settings, RefreshCw } from 'lucide-react';

const CreekManagement = () => {
  return (
    <>
      <Helmet>
        <title>Creek Management | OurCasts Admin</title>
      </Helmet>
      <AdminLayout>
        <div className="container py-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold">Creek Management</h1>
              <p className="text-muted-foreground">
                Manage creek data, settings, and system-wide operations
              </p>
            </div>
            <div className="flex gap-2">
              <Button asChild variant="outline">
                <Link href="/admin/creek-import">
                  <UploadIcon className="h-4 w-4 mr-2" />
                  Import Creeks
                </Link>
              </Button>
              <Button asChild>
                <Link href="/admin/creeks">
                  <DatabaseIcon className="h-4 w-4 mr-2" />
                  Creek Data
                </Link>
              </Button>
            </div>
          </div>

          <Tabs defaultValue="operations">
            <TabsList className="grid w-full md:w-[400px] grid-cols-2">
              <TabsTrigger value="operations">
                <RefreshCw className="h-4 w-4 mr-2" />
                Operations
              </TabsTrigger>
              <TabsTrigger value="settings">
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="operations" className="py-4">
              <div className="grid gap-6">
                <CreekBaselineRecalculation />

                <Card>
                  <CardHeader>
                    <CardTitle>Refresh Creek Metadata</CardTitle>
                    <CardDescription>
                      Refresh USGS metadata for all creeks in the system
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">
                      This operation will clear the creek metadata cache and force refresh from the USGS API for all creeks.
                      This is useful if you want to ensure all creek data is up-to-date with the USGS database.
                    </p>
                    <Button variant="outline">
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh All Creek Metadata
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
            
            <TabsContent value="settings" className="py-4">
              <Card>
                <CardHeader>
                  <CardTitle>Creek System Settings</CardTitle>
                  <CardDescription>
                    Configure system-wide settings for creeks
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">
                    Creek system settings will be added in a future update.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </AdminLayout>
    </>
  );
};

export default CreekManagement;