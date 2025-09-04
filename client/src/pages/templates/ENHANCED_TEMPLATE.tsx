import { useQuery, useMutation } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Plus, Settings, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface {{ComponentName}}Props {
  // Add your props here
}

export default function {{ComponentName}}(props: {{ComponentName}}Props) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Example query with proper error handling
  const { 
    data, 
    isLoading: dataLoading, 
    error,
    refetch 
  } = useQuery({
    queryKey: ['{{apiEndpoint}}'],
    queryFn: async () => {
      return await apiRequest('{{apiEndpoint}}');
    },
    enabled: false, // Enable when you have a real API endpoint
    retry: 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Example mutation with proper error handling
  const createMutation = useMutation({
    mutationFn: async (newData: any) => {
      return await apiRequest('{{apiEndpoint}}', {
        method: 'POST',
        data: newData,
      });
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['{{apiEndpoint}}'] });
      toast({
        title: "Success",
        description: "Item created successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create item",
        variant: "destructive",
      });
    },
  });

  const handleCreate = async () => {
    try {
      setIsLoading(true);
      createMutation.mutate({
        // Your data here
        name: "New Item",
        description: "Created from template",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = () => {
    refetch();
  };

  // Loading state
  if (dataLoading) {
    return (
      <div className="space-y-6">
        <div className="border-b pb-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-96 mt-2" />
        </div>
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-80" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-32 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div className="border-b pb-6">
          <h1 className="text-4xl font-bold">{{PageTitle}}</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            {{PageDescription}}
          </p>
        </div>
        
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <AlertCircle className="h-8 w-8 text-destructive" />
              <div className="flex-1">
                <h3 className="font-semibold text-destructive">
                  Failed to load data
                </h3>
                <p className="text-sm text-muted-foreground">
                  {error.message || 'An unexpected error occurred'}
                </p>
              </div>
              <Button 
                variant="outline" 
                onClick={handleRefresh}
                disabled={dataLoading}
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main content
  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="border-b pb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold">{{PageTitle}}</h1>
            <p className="text-muted-foreground mt-2 text-lg">
              {{PageDescription}}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="outline" 
              onClick={handleRefresh}
              disabled={dataLoading}
              size="sm"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={handleCreate} disabled={isLoading}>
              <Plus className="mr-2 h-4 w-4" />
              Create New
            </Button>
          </div>
        </div>
      </div>

      {/* Status Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Items
            </CardTitle>
            <Badge variant="secondary">
              {data?.length || 0}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              items in database
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Active
            </CardTitle>
            <Badge variant="default">
              {data?.filter((item: any) => item.active)?.length || 0}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {data?.filter((item: any) => item.active)?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              active items
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Recent
            </CardTitle>
            <Badge variant="outline">
              New
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              in last 24 hours
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Settings
            </CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">✓</div>
            <p className="text-xs text-muted-foreground">
              configured
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Card>
        <CardHeader>
          <CardTitle>{{SectionTitle}}</CardTitle>
          <CardDescription>
            {{SectionDescription}}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="rounded-lg border-2 border-dashed border-muted-foreground/25 p-8">
              <div className="text-center">
                <div className="mx-auto h-12 w-12 text-muted-foreground/60">
                  <Plus className="h-full w-full" />
                </div>
                <h3 className="mt-4 text-lg font-semibold">
                  Content Placeholder
                </h3>
                <p className="mt-2 text-muted-foreground">
                  This is an enhanced template page. Replace this section with your actual content implementation.
                </p>
                <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
                  <Button onClick={handleCreate} disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Creating..." : "Add Content"}
                  </Button>
                  <Button variant="outline" onClick={() => {
                    toast({
                      title: "Template Action",
                      description: "This is a template action button",
                    });
                  }}>
                    Secondary Action
                  </Button>
                </div>
              </div>
            </div>

            {/* Example data display */}
            {data && data.length > 0 && (
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-muted-foreground">
                  Sample Data Display
                </h4>
                <div className="grid gap-2">
                  {data.slice(0, 3).map((item: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <span className="font-medium">
                          {item.name || `Item ${index + 1}`}
                        </span>
                        <div className="text-sm text-muted-foreground">
                          {item.description || 'No description'}
                        </div>
                      </div>
                      <Badge variant={item.active ? "default" : "secondary"}>
                        {item.active ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}