import React from 'react';
import { Helmet } from 'react-helmet-async';
import AdminLayout from '@/components/admin/layout';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, Smartphone, Laptop, LayoutGrid, Undo2 } from 'lucide-react';

/**
 * Modern UI Entry Point
 * This component serves as a gateway to the new mobile-inspired admin dashboard
 */
const ModernUiEntry: React.FC = () => {
  return (
    <AdminLayout>
      <Helmet>
        <title>Modern Admin Dashboard | OurCasts</title>
      </Helmet>
      
      <div className="container mx-auto py-8">
        <div className="flex flex-col gap-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Modern Admin Dashboard</h1>
            <p className="text-muted-foreground">
              Experience our new mobile-inspired admin interface with improved UI and performance
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Smartphone className="h-5 w-5 text-primary" />
                  Modern Mobile UI
                </CardTitle>
                <CardDescription>
                  Our redesigned admin dashboard optimized for all devices
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 mt-0.5" />
                    <p>Mobile-first design with responsive layouts</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 mt-0.5" />
                    <p>Improved loading performance with intelligent caching</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 mt-0.5" />
                    <p>Streamlined workflow with contextual actions</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 mt-0.5" />
                    <p>Consistent error handling and graceful fallbacks</p>
                  </div>
                </div>
                
                <div className="flex justify-center">
                  <img 
                    src="/admin-dashboard-preview.png" 
                    alt="Modern Admin Dashboard Preview" 
                    className="rounded-md border shadow-sm max-w-full h-auto"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YxZjVmOSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMThweCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgZmlsbD0iIzY0NzQ4YiI+TW9kZXJuIEFkbWluIERhc2hib2FyZDwvdGV4dD48L3N2Zz4=';
                    }}
                  />
                </div>
              </CardContent>
              <CardFooter>
                <div className="w-full space-y-3">
                  <Button className="w-full gap-2" size="lg" asChild>
                    <a href="/admin/new/dashboard">
                      <LayoutGrid className="h-5 w-5" />
                      <span>Launch Modern Dashboard</span>
                    </a>
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    The new dashboard will open in this browser window
                  </p>
                </div>
              </CardFooter>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Laptop className="h-5 w-5 text-blue-500" />
                  Classic Admin Interface
                </CardTitle>
                <CardDescription>
                  Continue using the existing admin interface
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 mt-0.5" />
                    <p>Familiar layout and navigation</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 mt-0.5" />
                    <p>Access to all existing admin functionality</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 mt-0.5" />
                    <p>Traditional desktop-oriented experience</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-500 mt-0.5" />
                    <p>Standard UI components and interactions</p>
                  </div>
                </div>
                
                <div className="py-8 flex items-center justify-center border rounded-md bg-muted/40">
                  <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Laptop className="h-16 w-16" />
                    <p>Classic Admin Interface</p>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <div className="w-full space-y-3">
                  <Button variant="outline" className="w-full gap-2" size="lg" asChild>
                    <a href="/admin">
                      <Undo2 className="h-5 w-5" />
                      <span>Return to Classic Dashboard</span>
                    </a>
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    Continue using the original admin interface
                  </p>
                </div>
              </CardFooter>
            </Card>
          </div>
          
          <div className="bg-muted p-6 rounded-lg">
            <h2 className="text-xl font-semibold mb-3">About the New Dashboard</h2>
            <p className="mb-4">
              Our new mobile-inspired admin dashboard provides a modern, responsive user interface that works seamlessly across all devices while fixing loading and performance issues in the original interface.
            </p>
            <p>
              During this transition period, both admin interfaces will remain available. Feel free to try the new experience and provide feedback as we continue to improve it.
            </p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default ModernUiEntry;