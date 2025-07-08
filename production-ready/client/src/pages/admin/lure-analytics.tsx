import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet';
import { DatePicker } from '@/components/ui/date-picker';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, LineChart, PieChart } from '@/components/ui/charts';
import AdminLayout from '@/components/admin/layout';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { format, subDays } from 'date-fns';

// Type definitions for analytics data
interface ViewStats {
  totalViews: number;
  avgViews: number;
  maxViews: number;
}

interface ClickData {
  date: string;
  count: number;
}

interface TopLure {
  id: number;
  name: string;
  slug: string;
  viewCount: number;
  price: number;
}

interface TopSource {
  sourceId: number;
  sourceName: string;
  count: number;
}

interface LureAnalyticsData {
  viewStats: ViewStats;
  clickData: ClickData[];
  topLures: TopLure[];
  topSources: TopSource[];
}

export function LureAnalyticsPage() {
  // Date range state
  const [startDate, setStartDate] = useState<Date | undefined>(subDays(new Date(), 30));
  const [endDate, setEndDate] = useState<Date | undefined>(new Date());
  const [activeTab, setActiveTab] = useState('overview');

  // Format dates for API query
  const formattedStartDate = startDate ? format(startDate, 'yyyy-MM-dd') : '';
  const formattedEndDate = endDate ? format(endDate, 'yyyy-MM-dd') : '';

  // Fetch analytics data
  const { data, isLoading, error, refetch } = useQuery<LureAnalyticsData>({
    queryKey: ['/api/admin/lure-analytics', formattedStartDate, formattedEndDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', formattedStartDate);
      if (endDate) params.append('endDate', formattedEndDate);
      
      const response = await fetch(`/api/admin/lure-analytics?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch analytics data');
      }
      
      return response.json();
    }
  });

  // Process data for charts
  const clickChartData = data?.clickData?.map(item => ({
    name: new Date(item.date).toLocaleDateString(),
    clicks: Number(item.count)
  })) || [];

  const topLuresChartData = data?.topLures?.map(lure => ({
    name: lure.name,
    views: lure.viewCount
  })) || [];

  const topSourcesChartData = data?.topSources?.map(source => ({
    name: source.sourceName || `Source ID ${source.sourceId}`,
    clicks: Number(source.count)
  })) || [];

  // Columns for lures table
  const lureColumns = [
    { header: 'Lure Name', accessorKey: 'name' },
    { header: 'Slug', accessorKey: 'slug' },
    { header: 'Views', accessorKey: 'viewCount' },
    { 
      header: 'Actions', 
      cell: ({ row }: any) => (
        <Button size="sm" onClick={() => window.location.href = `/lures/${row.original.slug}`}>
          View
        </Button>
      )
    }
  ];

  // Columns for sources table
  const sourceColumns = [
    { header: 'Source Name', accessorKey: 'sourceName' },
    { header: 'Click Count', accessorKey: 'count' },
    { 
      header: 'Actions', 
      cell: ({ row }: any) => (
        <Button size="sm" onClick={() => window.location.href = `/admin/lure-sources`}>
          Manage
        </Button>
      )
    }
  ];

  // Function to handle date change and refetch
  const handleDateChange = () => {
    refetch();
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Helmet>
          <title>Lure Analytics - Admin Dashboard</title>
        </Helmet>
        
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <h1 className="text-2xl font-bold">Lure Analytics</h1>
          
          <div className="flex flex-col md:flex-row gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm">From:</span>
              <DatePicker
                date={startDate}
                setDate={setStartDate}
                onChange={handleDateChange}
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm">To:</span>
              <DatePicker
                date={endDate}
                setDate={setEndDate}
                onChange={handleDateChange}
              />
            </div>
            <Button variant="outline" onClick={() => refetch()}>
              Update
            </Button>
          </div>
        </div>
        
        {isLoading ? (
          <div className="flex justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center text-destructive">
                Error loading analytics data. Please try again.
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Views</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {data?.viewStats?.totalViews || 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Average Views per Lure</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {data?.viewStats?.avgViews ? Math.round(Number(data.viewStats.avgViews)) : 0}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Total Clicks to Sources</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {data?.clickData?.reduce((sum, item) => sum + Number(item.count), 0) || 0}
                  </div>
                </CardContent>
              </Card>
            </div>
            
            <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="lures">Top Lures</TabsTrigger>
                <TabsTrigger value="sources">Top Sources</TabsTrigger>
              </TabsList>
              
              <TabsContent value="overview">
                <Card>
                  <CardHeader>
                    <CardTitle>Clicks Over Time</CardTitle>
                    <CardDescription>
                      External clicks to retailer sources over the selected date range
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-80">
                      {clickChartData.length > 0 ? (
                        <LineChart 
                          data={clickChartData} 
                          index="name"
                          categories={['clicks']}
                          colors={['primary']}
                          valueFormatter={(value) => `${value} clicks`}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          No click data available for the selected period
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="lures">
                <Card>
                  <CardHeader>
                    <CardTitle>Most Viewed Lures</CardTitle>
                    <CardDescription>
                      Top 10 lures by page views
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-80 mb-6">
                      {topLuresChartData.length > 0 ? (
                        <BarChart 
                          data={topLuresChartData.slice(0, 10)} 
                          index="name"
                          categories={['views']}
                          colors={['primary']}
                          valueFormatter={(value) => `${value} views`}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          No lure view data available
                        </div>
                      )}
                    </div>
                    
                    <DataTable 
                      columns={lureColumns} 
                      data={data?.topLures || []}
                      noResultsMessage="No lure data available"
                    />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="sources">
                <Card>
                  <CardHeader>
                    <CardTitle>Most Clicked Sources</CardTitle>
                    <CardDescription>
                      Distribution of clicks by retailer source
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-80 mb-6">
                      {topSourcesChartData.length > 0 ? (
                        <PieChart 
                          data={topSourcesChartData} 
                          index="name"
                          categories={['clicks']}
                          colors={['primary', 'secondary', 'accent', 'blue', 'green', 'red', 'orange', 'purple', 'teal']}
                          valueFormatter={(value) => `${value} clicks`}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          No source click data available
                        </div>
                      )}
                    </div>
                    
                    <DataTable 
                      columns={sourceColumns} 
                      data={data?.topSources || []}
                      noResultsMessage="No source data available"
                    />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </AdminLayout>
  );
}

export default LureAnalyticsPage;