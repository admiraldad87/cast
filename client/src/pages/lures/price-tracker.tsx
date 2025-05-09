import React, { useState } from 'react';
import { useLocation } from 'wouter';
import { useLurePrices } from '@/hooks/use-lure-prices';
import { useUser } from '@/hooks/use-user';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  AlertCircle, 
  Bell, 
  BellOff, 
  Check, 
  ChevronDown, 
  ExternalLink, 
  Mail, 
  Phone, 
  Search, 
  Trash2 
} from 'lucide-react';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { formatDistanceToNow } from 'date-fns';
import type { Lure } from '@shared/schema';

export default function PriceTrackerPage() {
  const { isLoggedIn } = useUser();
  const [location, navigate] = useLocation();
  const { 
    sources, 
    sourcesLoading, 
    alerts, 
    alertsLoading, 
    refetchAlerts,
    deleteAlert,
    updateAlert
  } = useLurePrices();
  
  const [activeTab, setActiveTab] = useState('my-alerts');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Lure[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Handle search for lures
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const response = await fetch(`/api/lures/search?q=${encodeURIComponent(searchQuery)}`);
      if (!response.ok) throw new Error('Search failed');
      
      const data = await response.json();
      setSearchResults(data);
    } catch (error) {
      console.error('Error searching lures:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Handle deletion of an alert
  const handleDeleteAlert = async (alertId: number) => {
    try {
      await deleteAlert(alertId);
      await refetchAlerts();
    } catch (error) {
      console.error('Error deleting alert:', error);
    }
  };

  // Handle toggling alert status
  const handleToggleAlert = async (alertId: number, isActive: boolean) => {
    try {
      await updateAlert({ id: alertId, isActive: !isActive });
      await refetchAlerts();
    } catch (error) {
      console.error('Error toggling alert:', error);
    }
  };

  // Handle toggling notification channels
  const handleToggleNotification = async (
    alertId: number, 
    channel: 'emailAlert' | 'smsAlert' | 'pushAlert', 
    currentValue: boolean
  ) => {
    try {
      await updateAlert({ id: alertId, [channel]: !currentValue });
      await refetchAlerts();
    } catch (error) {
      console.error(`Error toggling ${channel}:`, error);
    }
  };

  return (
    <div className="container py-6 space-y-6">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Lure Price Tracker</h1>
        <p className="text-muted-foreground">
          Track prices across multiple stores and set alerts for the best deals on fishing lures
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <Card className="bg-card">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                <CardTitle>Find Lures</CardTitle>
              </div>
              <CardDescription>
                Search for lures to track or view price history
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex w-full items-center space-x-2">
                <Input
                  type="text"
                  placeholder="Search lures by name, brand, etc."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
                <Button 
                  onClick={handleSearch} 
                  disabled={isSearching || !searchQuery.trim()}
                >
                  {isSearching ? 'Searching...' : 'Search'}
                </Button>
              </div>
              
              {isSearching ? (
                <div className="mt-4 space-y-4">
                  <Skeleton className="h-[60px] w-full" />
                  <Skeleton className="h-[60px] w-full" />
                  <Skeleton className="h-[60px] w-full" />
                </div>
              ) : searchResults.length > 0 ? (
                <div className="mt-4">
                  <div className="text-sm text-muted-foreground mb-2">
                    Found {searchResults.length} lures
                  </div>
                  <div className="space-y-3">
                    {searchResults.map((lure) => (
                      <Card key={lure.id} className="overflow-hidden">
                        <div className="flex items-center p-2">
                          <div className="h-12 w-12 rounded-md overflow-hidden mr-3 bg-muted">
                            {lure.imageUrl ? (
                              <img 
                                src={lure.imageUrl} 
                                alt={lure.name} 
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center bg-muted">
                                <span className="text-xs text-muted-foreground">No image</span>
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">{lure.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {lure.manufacturer || 'Unknown manufacturer'}
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/lures/${lure.id}`)}
                          >
                            View Details
                          </Button>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ) : (
                searchQuery.trim() && (
                  <div className="mt-4 text-center py-8 text-muted-foreground">
                    {searchResults.length === 0 && !isSearching ? (
                      <>No lures found matching your search.</>
                    ) : (
                      <>Search for lures to view prices and set alerts.</>
                    )}
                  </div>
                )
              )}
            </CardContent>
          </Card>
        </div>
        
        <div className="w-full md:w-96">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                <CardTitle>Price Alerts</CardTitle>
              </div>
              <CardDescription>
                Get notified when prices drop below your target
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!isLoggedIn ? (
                <div className="text-center py-4">
                  <p className="text-muted-foreground mb-3">
                    Sign in to set up and manage price alerts
                  </p>
                  <Button onClick={() => navigate('/auth')}>
                    Sign In / Register
                  </Button>
                </div>
              ) : alertsLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-[40px] w-full" />
                  <Skeleton className="h-[40px] w-full" />
                </div>
              ) : alerts && alerts.length > 0 ? (
                <div className="space-y-2">
                  {alerts.slice(0, 3).map(alert => (
                    <div key={alert.id} className="flex items-center justify-between p-2 border rounded-md">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{alert.lureName}</div>
                        <div className="text-sm">
                          Target: <span className="font-semibold">${alert.targetPrice.toFixed(2)}</span>
                          {alert.currentBestPrice && (
                            <span className={`ml-2 ${alert.priceReached ? 'text-green-500' : 'text-muted-foreground'}`}>
                              Current: ${alert.currentBestPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleToggleAlert(alert.id, alert.isActive)}
                      >
                        {alert.isActive ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                      </Button>
                    </div>
                  ))}
                  
                  {alerts.length > 3 && (
                    <Button 
                      variant="link" 
                      className="w-full" 
                      onClick={() => setActiveTab('my-alerts')}
                    >
                      View all {alerts.length} alerts
                    </Button>
                  )}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  You don't have any price alerts yet.
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="mt-4">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                <CardTitle>Tracked Sources</CardTitle>
              </div>
              <CardDescription>
                Stores we search for the best prices
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sourcesLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-[30px] w-full" />
                  <Skeleton className="h-[30px] w-full" />
                  <Skeleton className="h-[30px] w-full" />
                </div>
              ) : sources && sources.length > 0 ? (
                <div className="space-y-2">
                  {sources.map(source => (
                    <div key={source.id} className="flex items-center">
                      <div className="h-6 w-6 rounded-md overflow-hidden mr-3 bg-background flex-shrink-0">
                        {source.logoUrl ? (
                          <img 
                            src={source.logoUrl} 
                            alt={source.name} 
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <div className="h-full w-full flex items-center justify-center">
                            <span className="text-xs">{source.name.charAt(0)}</span>
                          </div>
                        )}
                      </div>
                      <div className="text-sm flex-1">{source.name}</div>
                      <Button
                        variant="ghost"
                        size="icon"
                        asChild
                      >
                        <a href={source.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  No price sources configured yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      
      {isLoggedIn && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
          <TabsList>
            <TabsTrigger value="my-alerts">My Price Alerts</TabsTrigger>
            <TabsTrigger value="popular-lures">Popular Lures</TabsTrigger>
            <TabsTrigger value="price-drops">Recent Price Drops</TabsTrigger>
          </TabsList>
          
          <TabsContent value="my-alerts" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Your Price Alerts</CardTitle>
                <CardDescription>
                  Manage your price alerts and notification preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                {alertsLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-[60px] w-full" />
                    <Skeleton className="h-[60px] w-full" />
                    <Skeleton className="h-[60px] w-full" />
                  </div>
                ) : alerts && alerts.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Lure</TableHead>
                        <TableHead>Target Price</TableHead>
                        <TableHead>Current Price</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Notifications</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {alerts.map(alert => (
                        <TableRow key={alert.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 rounded-md overflow-hidden mr-2 bg-muted">
                                {alert.lureImage ? (
                                  <img 
                                    src={alert.lureImage} 
                                    alt={alert.lureName} 
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center">
                                    <span className="text-xs text-muted-foreground">No img</span>
                                  </div>
                                )}
                              </div>
                              <div>
                                <div className="font-medium">{alert.lureName}</div>
                                <div className="text-xs text-muted-foreground">
                                  {alert.sourceCount} sources tracked
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">${alert.targetPrice.toFixed(2)}</div>
                          </TableCell>
                          <TableCell>
                            {alert.currentBestPrice ? (
                              <div className={alert.priceReached ? 'text-green-500 font-medium' : ''}>
                                ${alert.currentBestPrice.toFixed(2)}
                              </div>
                            ) : (
                              <div className="text-muted-foreground">N/A</div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Switch
                                checked={alert.isActive}
                                onCheckedChange={() => handleToggleAlert(alert.id, alert.isActive)}
                                aria-label="Toggle alert"
                              />
                              <span className="ml-2 text-sm">
                                {alert.isActive ? 'Active' : 'Paused'}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button
                                variant={alert.emailAlert ? 'default' : 'outline'}
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => handleToggleNotification(alert.id, 'emailAlert', alert.emailAlert)}
                                title="Email notifications"
                              >
                                <Mail className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant={alert.smsAlert ? 'default' : 'outline'}
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => handleToggleNotification(alert.id, 'smsAlert', alert.smsAlert)}
                                title="SMS notifications"
                              >
                                <Phone className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant={alert.pushAlert ? 'default' : 'outline'}
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => handleToggleNotification(alert.id, 'pushAlert', alert.pushAlert)}
                                title="Push notifications"
                              >
                                <Bell className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => navigate(`/lures/${alert.lureId}`)}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Delete Price Alert</DialogTitle>
                                    <DialogDescription>
                                      Are you sure you want to delete your price alert for "{alert.lureName}"?
                                    </DialogDescription>
                                  </DialogHeader>
                                  <DialogFooter>
                                    <Button variant="outline" onClick={() => {}}>Cancel</Button>
                                    <Button 
                                      variant="destructive"
                                      onClick={() => handleDeleteAlert(alert.id)}
                                    >
                                      Delete Alert
                                    </Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-12 space-y-4">
                    <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground" />
                    <div>
                      <h3 className="text-lg font-medium">No price alerts set</h3>
                      <p className="text-muted-foreground mt-1">
                        Search for lures and set price targets to get notified about deals
                      </p>
                    </div>
                    <Button onClick={() => setActiveTab('popular-lures')}>
                      Browse Popular Lures
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="popular-lures" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Popular Lures</CardTitle>
                <CardDescription>
                  The most viewed and tracked lures on OurCasts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <p className="text-muted-foreground">
                    Popular lures data is currently being loaded...
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="price-drops" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Recent Price Drops</CardTitle>
                <CardDescription>
                  Lures with recent price decreases
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <p className="text-muted-foreground">
                    Price drop data is currently being loaded...
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}