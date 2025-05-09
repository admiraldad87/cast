import React, { useState } from 'react';
import { useParams, useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useLurePrices } from '@/hooks/use-lure-prices';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';
import { 
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  History,
  Home,
  Info,
  LineChart,
  Mail,
  Phone,
  Settings,
  ShoppingCart,
  Star,
  ThumbsUp,
} from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import type { Lure } from '@shared/schema';

// Using recharts for price history charts
import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';

export default function LureDetailPage() {
  const { id: lureIdStr } = useParams();
  const lureId = parseInt(lureIdStr);
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const { isLoggedIn } = useUser();
  const { 
    getLurePrices, 
    createAlert 
  } = useLurePrices();
  
  // Chart settings for price history
  const [timeRange, setTimeRange] = useState('30d');
  const [activeTab, setActiveTab] = useState('prices');

  // Price alert creation form
  const [targetPrice, setTargetPrice] = useState(0);
  const [emailAlert, setEmailAlert] = useState(true);
  const [smsAlert, setSmsAlert] = useState(false);
  const [pushAlert, setPushAlert] = useState(true);
  const [anySource, setAnySource] = useState(true);
  const [selectedSourceId, setSelectedSourceId] = useState<number | null>(null);
  const [showAlertDialog, setShowAlertDialog] = useState(false);

  // Get lure data directly
  const { 
    data: lure, 
    isLoading: lureLoading, 
    error: lureError 
  } = useQuery<Lure>({
    queryKey: [`/api/lures/${lureId}`],
    enabled: !isNaN(lureId),
  });

  // Get prices from all sources and price history
  const { 
    data: priceData, 
    isLoading: priceLoading, 
    error: priceError 
  } = getLurePrices(lureId);

  // Handle setting up a price alert
  const handleCreateAlert = async () => {
    if (!isLoggedIn) {
      toast({
        title: 'Sign in required',
        description: 'You need to be signed in to set price alerts',
        variant: 'destructive',
      });
      navigate('/auth');
      return;
    }

    if (!lureId || targetPrice <= 0) {
      toast({
        title: 'Invalid price',
        description: 'Please set a valid target price',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createAlert({
        lureId,
        targetPrice,
        emailAlert,
        smsAlert,
        pushAlert,
        anySource,
        specificSourceId: anySource ? undefined : selectedSourceId ?? undefined,
      });

      setShowAlertDialog(false);
      toast({
        title: 'Price Alert Created',
        description: `You'll be notified when the price drops below $${targetPrice.toFixed(2)}`,
        variant: 'success',
      });
    } catch (error: any) {
      toast({
        title: 'Error Creating Alert',
        description: error.message || 'Failed to create price alert',
        variant: 'destructive',
      });
    }
  };

  // Set up initial target price when price data loads
  React.useEffect(() => {
    if (priceData?.currentLowestPrice?.price) {
      // Set target price slightly below current lowest price
      const currentPrice = parseFloat(priceData.currentLowestPrice.price.toString());
      const suggestedPrice = Math.max(currentPrice * 0.9, currentPrice - 5).toFixed(2);
      setTargetPrice(parseFloat(suggestedPrice));
    }
  }, [priceData]);

  // Format price history data for charts
  const getChartData = () => {
    if (!priceData?.historyBySource) return [];

    // Get data for the selected time range
    const now = new Date();
    const rangeMap: Record<string, number> = {
      '7d': 7,
      '30d': 30,
      '90d': 90,
      'all': 3650, // ~10 years (essentially all data)
    };
    
    const daysToInclude = rangeMap[timeRange] || 30;
    const cutoffDate = new Date(now.getTime() - (daysToInclude * 24 * 60 * 60 * 1000));

    // Process data for each source
    const filteredData: Record<string, any[]> = {};
    Object.entries(priceData.historyBySource).forEach(([source, dataPoints]) => {
      filteredData[source] = dataPoints
        .filter(point => new Date(point.date) >= cutoffDate)
        .map(point => ({
          ...point,
          date: format(new Date(point.date), 'MMM dd'), // Format date for display
        }));
    });

    return filteredData;
  };

  const chartData = React.useMemo(() => getChartData(), [priceData, timeRange]);

  // Generate color based on source name (for consistent chart colors)
  const getSourceColor = (sourceName: string): string => {
    const colors = [
      '#ff6b6b', '#48dbfb', '#1dd1a1', '#feca57', 
      '#54a0ff', '#5f27cd', '#ff9f43', '#00d2d3', 
      '#10ac84', '#ee5253', '#2e86de', '#341f97'
    ];
    
    // Simple hash function to get consistent colors
    let hash = 0;
    for (let i = 0; i < sourceName.length; i++) {
      hash = sourceName.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    return colors[Math.abs(hash) % colors.length];
  };

  if (lureLoading || priceLoading) {
    return (
      <div className="container py-8">
        <div className="space-y-6">
          <Skeleton className="h-8 w-1/3" />
          <div className="flex flex-col md:flex-row gap-8">
            <div className="md:w-1/3">
              <Skeleton className="h-[300px] w-full rounded-md" />
            </div>
            <div className="flex-1 space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-6 w-1/3" />
              <Skeleton className="h-[120px] w-full" />
              <div className="pt-4">
                <Skeleton className="h-10 w-[120px]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (lureError || priceError || !lure) {
    return (
      <div className="container py-8">
        <Card className="max-w-xl mx-auto">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Error Loading Data
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p>We couldn't load the lure information. Please try again later.</p>
            <Button
              className="mt-4"
              onClick={() => navigate('/lures/price-tracker')}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Back to Price Tracker
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container py-6 space-y-6">
      {/* Breadcrumbs */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/">
              <Home className="h-3.5 w-3.5 mr-1" />
              Home
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/lures/price-tracker">Price Tracker</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{lure.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Lure Header */}
      <div className="flex flex-col md:flex-row gap-6">
        {/* Lure Image */}
        <div className="md:w-1/3 rounded-xl overflow-hidden bg-card flex items-center justify-center p-4">
          {lure.imageUrl ? (
            <img 
              src={lure.imageUrl} 
              alt={lure.name} 
              className="max-h-[300px] w-auto object-contain mx-auto"
            />
          ) : (
            <div className="h-[300px] w-full flex items-center justify-center bg-muted rounded-md">
              <span className="text-muted-foreground">No image available</span>
            </div>
          )}
        </div>

        {/* Lure Details */}
        <div className="flex-1 space-y-4">
          <h1 className="text-3xl font-bold tracking-tight">{lure.name}</h1>
          
          <div className="flex flex-wrap items-center gap-3">
            {lure.brandId && (
              <Badge variant="outline" className="py-1 px-2">
                {priceData?.lure?.brand?.name || 'Unknown Brand'}
              </Badge>
            )}
            {lure.categoryId && (
              <Badge variant="outline" className="py-1 px-2">
                {priceData?.lure?.category?.name || 'Uncategorized'}
              </Badge>
            )}
            {lure.color && (
              <Badge variant="outline" className="py-1 px-2 flex items-center gap-1.5">
                <div 
                  className="w-2.5 h-2.5 rounded-full" 
                  style={{ backgroundColor: lure.color }}
                ></div>
                {lure.colorDescription || lure.color}
              </Badge>
            )}
            {lure.size && (
              <Badge variant="outline" className="py-1 px-2">
                Size: {lure.size}
              </Badge>
            )}
            {lure.weight && (
              <Badge variant="outline" className="py-1 px-2">
                Weight: {lure.weight}
              </Badge>
            )}
          </div>

          <div>
            <h3 className="text-lg font-semibold">Best Prices</h3>
            <div className="space-y-2 mt-2">
              {priceData?.prices && priceData.prices.length > 0 ? (
                priceData.prices
                  .slice(0, 3)
                  .map((price, index) => (
                    <div 
                      key={price.sourceId} 
                      className={`flex items-center justify-between p-2 rounded-md border ${index === 0 ? 'border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-900' : 'border-card'}`}
                    >
                      <div className="flex items-center">
                        <div className="h-6 w-6 rounded-md overflow-hidden mr-2 bg-card flex-shrink-0">
                          {price.sourceLogo ? (
                            <img 
                              src={price.sourceLogo} 
                              alt={price.sourceName} 
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center">
                              <span className="text-xs">{price.sourceName.charAt(0)}</span>
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-medium text-sm">{price.sourceName}</div>
                          {index === 0 && (
                            <div className="text-xs text-green-600 dark:text-green-400">Best Price</div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center">
                        <div className={`font-semibold ${index === 0 ? 'text-green-600 dark:text-green-400' : ''}`}>
                          ${parseFloat(price.price.toString()).toFixed(2)}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="ml-2"
                          asChild
                        >
                          <a href={price.url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  ))
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  No price data available for this lure yet
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-2">
            <Dialog open={showAlertDialog} onOpenChange={setShowAlertDialog}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Bell className="h-4 w-4" />
                  Set Price Alert
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Set a Price Alert</DialogTitle>
                  <DialogDescription>
                    We'll notify you when {lure.name} drops below your target price.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-5 py-4">
                  <div className="space-y-3">
                    <Label>Target Price ${targetPrice.toFixed(2)}</Label>
                    <Slider
                      value={[targetPrice]}
                      min={1}
                      max={priceData?.highestPriceEver && !isNaN(priceData.highestPriceEver) ? 
                        parseFloat(priceData.highestPriceEver.toString()) * 1.2 : 100}
                      step={0.01}
                      onValueChange={(values) => setTargetPrice(values[0])}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>$1.00</span>
                      <span>
                        ${priceData?.highestPriceEver ? 
                          (parseFloat(priceData.highestPriceEver.toString()) * 1.2).toFixed(2) : 
                          '100.00'
                        }
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Notification Channels</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="email-notification" className="cursor-pointer">
                          Email Notifications
                        </Label>
                        <Switch
                          id="email-notification"
                          checked={emailAlert}
                          onCheckedChange={setEmailAlert}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="sms-notification" className="cursor-pointer">
                          SMS Notifications
                        </Label>
                        <Switch
                          id="sms-notification"
                          checked={smsAlert}
                          onCheckedChange={setSmsAlert}
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="push-notification" className="cursor-pointer">
                          Push Notifications
                        </Label>
                        <Switch
                          id="push-notification"
                          checked={pushAlert}
                          onCheckedChange={setPushAlert}
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Price Source</h4>
                    <div className="space-y-2">
                      <div className="flex items-center">
                        <Checkbox
                          id="any-source"
                          checked={anySource}
                          onCheckedChange={(checked) => setAnySource(checked === true)}
                        />
                        <Label htmlFor="any-source" className="ml-2 cursor-pointer">
                          Alert me for any source with this price
                        </Label>
                      </div>
                      {!anySource && priceData?.prices && priceData.prices.length > 0 && (
                        <div className="mt-2 pl-7">
                          <Label>Select a specific source:</Label>
                          <div className="mt-2 space-y-2">
                            {priceData.prices.map((price) => (
                              <div 
                                key={price.sourceId} 
                                className={`p-2 rounded-md border cursor-pointer ${
                                  selectedSourceId === price.sourceId 
                                    ? 'border-primary bg-primary/10' 
                                    : 'border-muted'
                                }`}
                                onClick={() => setSelectedSourceId(price.sourceId)}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center">
                                    <div className="h-5 w-5 rounded-md overflow-hidden mr-2 bg-card flex-shrink-0">
                                      {price.sourceLogo ? (
                                        <img 
                                          src={price.sourceLogo} 
                                          alt={price.sourceName} 
                                          className="h-full w-full object-contain"
                                        />
                                      ) : (
                                        <div className="h-full w-full flex items-center justify-center">
                                          <span className="text-xs">{price.sourceName.charAt(0)}</span>
                                        </div>
                                      )}
                                    </div>
                                    <span>{price.sourceName}</span>
                                  </div>
                                  <span className="font-medium">
                                    ${parseFloat(price.price.toString()).toFixed(2)}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    variant="outline" 
                    onClick={() => setShowAlertDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleCreateAlert}
                    disabled={!targetPrice || (!anySource && !selectedSourceId)}
                  >
                    Create Alert
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            
            {priceData?.currentLowestPrice && (
              <Button 
                variant="outline" 
                className="gap-2"
                asChild
              >
                <a 
                  href={priceData.currentLowestPrice.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                >
                  <ShoppingCart className="h-4 w-4" />
                  Buy Now (${parseFloat(priceData.currentLowestPrice.price.toString()).toFixed(2)})
                </a>
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Description */}
      {lure.description && (
        <Card>
          <CardHeader>
            <CardTitle>Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{lure.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Tabs for Prices, History, etc. */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-8">
        <TabsList>
          <TabsTrigger value="prices">All Prices</TabsTrigger>
          <TabsTrigger value="history">Price History</TabsTrigger>
          <TabsTrigger value="details">Details & Specs</TabsTrigger>
          <TabsTrigger value="reviews">Reviews</TabsTrigger>
        </TabsList>
        
        <TabsContent value="prices" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Price Comparison</CardTitle>
              <CardDescription>
                Current prices across all tracked sources
              </CardDescription>
            </CardHeader>
            <CardContent>
              {priceData?.prices && priceData.prices.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Source</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Last Updated</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {priceData.prices.map((price) => (
                      <TableRow key={price.sourceId}>
                        <TableCell>
                          <div className="flex items-center">
                            <div className="h-6 w-6 rounded-md overflow-hidden mr-3 bg-card flex-shrink-0">
                              {price.sourceLogo ? (
                                <img 
                                  src={price.sourceLogo} 
                                  alt={price.sourceName} 
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <div className="h-full w-full flex items-center justify-center">
                                  <span className="text-xs">{price.sourceName.charAt(0)}</span>
                                </div>
                              )}
                            </div>
                            <span>{price.sourceName}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={`font-medium ${
                            price.lowestPriceEver ? 'text-green-600 dark:text-green-400' : ''
                          }`}>
                            ${parseFloat(price.price.toString()).toFixed(2)}
                            {price.lowestPriceEver && (
                              <Badge variant="outline" className="ml-2 bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900">
                                Lowest Ever
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {price.inStock ? (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-900">
                              In Stock
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-900">
                              Out of Stock
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground text-sm">
                            {formatDistanceToNow(new Date(price.lastCheckedAt), { addSuffix: true })}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                          >
                            <a href={price.url} target="_blank" rel="noopener noreferrer">
                              Go to Store
                            </a>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  No price data available
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="history" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Price History</CardTitle>
                  <CardDescription>
                    Track how prices have changed over time
                  </CardDescription>
                </div>
                <div>
                  <div className="flex">
                    <Button
                      variant={timeRange === '7d' ? 'default' : 'outline'}
                      size="sm"
                      className="rounded-r-none"
                      onClick={() => setTimeRange('7d')}
                    >
                      7 Days
                    </Button>
                    <Button
                      variant={timeRange === '30d' ? 'default' : 'outline'}
                      size="sm"
                      className="rounded-none border-l-0"
                      onClick={() => setTimeRange('30d')}
                    >
                      30 Days
                    </Button>
                    <Button
                      variant={timeRange === '90d' ? 'default' : 'outline'}
                      size="sm"
                      className="rounded-none border-l-0"
                      onClick={() => setTimeRange('90d')}
                    >
                      90 Days
                    </Button>
                    <Button
                      variant={timeRange === 'all' ? 'default' : 'outline'}
                      size="sm"
                      className="rounded-l-none border-l-0"
                      onClick={() => setTimeRange('all')}
                    >
                      All Time
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {Object.keys(chartData).length > 0 ? (
                <div className="h-[400px] pt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis 
                        dataKey="date"
                        type="category"
                        allowDuplicatedCategory={false}
                        padding={{ left: 30, right: 30 }}
                      />
                      <YAxis />
                      <Tooltip 
                        formatter={(value: number) => [`$${value.toFixed(2)}`, 'Price']}
                        labelFormatter={(label) => `Date: ${label}`}
                      />
                      <Legend />
                      {Object.entries(chartData).map(([sourceName, data]) => (
                        <Line
                          key={sourceName}
                          data={data}
                          type="monotone"
                          dataKey="price"
                          name={sourceName}
                          stroke={getSourceColor(sourceName)}
                          activeDot={{ r: 8 }}
                          dot={{ strokeWidth: 2 }}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  No price history data available
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Price Statistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-primary/10 rounded-lg p-4">
                  <div className="text-sm text-muted-foreground">Current Lowest Price</div>
                  <div className="text-2xl font-bold mt-1">
                    ${priceData?.currentLowestPrice?.price ? 
                      parseFloat(priceData.currentLowestPrice.price.toString()).toFixed(2) : 
                      'N/A'
                    }
                  </div>
                  {priceData?.currentLowestPrice && (
                    <div className="text-sm mt-1">
                      at {priceData.currentLowestPrice.sourceName}
                    </div>
                  )}
                </div>
                
                <div className="bg-muted rounded-lg p-4">
                  <div className="text-sm text-muted-foreground">All-Time Lowest</div>
                  <div className="text-2xl font-bold mt-1">
                    ${priceData?.lowestPriceEver ? 
                      parseFloat(priceData.lowestPriceEver.toString()).toFixed(2) : 
                      'N/A'
                    }
                  </div>
                </div>
                
                <div className="bg-muted rounded-lg p-4">
                  <div className="text-sm text-muted-foreground">All-Time Highest</div>
                  <div className="text-2xl font-bold mt-1">
                    ${priceData?.highestPriceEver ? 
                      parseFloat(priceData.highestPriceEver.toString()).toFixed(2) : 
                      'N/A'
                    }
                  </div>
                </div>
              </div>
              
              {priceData?.priceHistory && priceData.priceHistory.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-2">Recent Price Changes</h3>
                  <div className="space-y-2">
                    {priceData.priceHistory.slice(0, 5).map((record, index) => {
                      const prevRecord = index < priceData.priceHistory.length - 1 
                        ? priceData.priceHistory[index + 1] 
                        : null;
                      const priceDifference = prevRecord 
                        ? parseFloat(record.price.toString()) - parseFloat(prevRecord.price.toString())
                        : 0;
                      
                      return (
                        <div 
                          key={index} 
                          className="flex items-center justify-between p-2 border rounded-md"
                        >
                          <div>
                            <div className="font-medium">${parseFloat(record.price.toString()).toFixed(2)}</div>
                            <div className="text-sm text-muted-foreground">{record.sourceName}</div>
                          </div>
                          {priceDifference !== 0 && prevRecord && (
                            <div className={`flex items-center ${
                              priceDifference < 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {priceDifference < 0 ? (
                                <ArrowDownRight className="h-4 w-4 mr-1" />
                              ) : (
                                <ArrowUpRight className="h-4 w-4 mr-1" />
                              )}
                              <span>${Math.abs(priceDifference).toFixed(2)}</span>
                            </div>
                          )}
                          <div className="text-sm text-muted-foreground">
                            {formatDistanceToNow(new Date(record.recordedAt), { addSuffix: true })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="details" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Details & Specifications</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold">Basic Information</h3>
                    <div className="space-y-2 mt-2">
                      <div className="flex justify-between py-2 border-b border-muted">
                        <span className="text-muted-foreground">Name</span>
                        <span className="font-medium">{lure.name}</span>
                      </div>
                      {lure.manufacturer && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Manufacturer</span>
                          <span className="font-medium">{lure.manufacturer}</span>
                        </div>
                      )}
                      {priceData?.lure?.brand?.name && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Brand</span>
                          <span className="font-medium">{priceData.lure.brand.name}</span>
                        </div>
                      )}
                      {priceData?.lure?.category?.name && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Category</span>
                          <span className="font-medium">{priceData.lure.category.name}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold">Physical Specifications</h3>
                    <div className="space-y-2 mt-2">
                      {lure.size && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Size</span>
                          <span className="font-medium">{lure.size}</span>
                        </div>
                      )}
                      {lure.weight && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Weight</span>
                          <span className="font-medium">{lure.weight}</span>
                        </div>
                      )}
                      {lure.length && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Length</span>
                          <span className="font-medium">{lure.length}</span>
                        </div>
                      )}
                      {lure.color && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Color</span>
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-4 h-4 rounded-full" 
                              style={{ backgroundColor: lure.color }}
                            ></div>
                            <span className="font-medium">{lure.colorDescription || lure.color}</span>
                          </div>
                        </div>
                      )}
                      {lure.pattern && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Pattern</span>
                          <span className="font-medium">{lure.pattern}</span>
                        </div>
                      )}
                      {lure.material && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Material</span>
                          <span className="font-medium">{lure.material}</span>
                        </div>
                      )}
                      {lure.hookSize && (
                        <div className="flex justify-between py-2 border-b border-muted">
                          <span className="text-muted-foreground">Hook Size</span>
                          <span className="font-medium">{lure.hookSize}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              
              {lure.additionalImages && lure.additionalImages.length > 0 && (
                <div className="mt-8">
                  <h3 className="text-lg font-semibold mb-4">Additional Images</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {lure.additionalImages.map((img, index) => (
                      <div key={index} className="aspect-square rounded-md overflow-hidden bg-muted">
                        <img 
                          src={img} 
                          alt={`${lure.name} - Image ${index + 1}`} 
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="reviews" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle>User Reviews</CardTitle>
                  <CardDescription>
                    See what other anglers think about this lure
                  </CardDescription>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold">{lure.averageRating ? lure.averageRating.toFixed(1) : 'N/A'}</div>
                  <div className="flex items-center justify-center mt-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-4 w-4 ${
                          lure.averageRating && star <= Math.round(lure.averageRating) 
                            ? 'text-yellow-500 fill-yellow-500' 
                            : 'text-muted'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {lure.reviewCount || 0} reviews
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <AlertCircle className="mx-auto h-12 w-12 mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">No reviews yet</h3>
                <p>Be the first to review this lure</p>
                <Button className="mt-4">
                  Write a Review
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}