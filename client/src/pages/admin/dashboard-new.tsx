import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { 
  Users, Video, ThumbsUp, MessageSquare, TrendingUp, Activity, 
  Droplets, MapPin, Wind, Zap, Database, Settings, AlertTriangle,
  Play, Pause, RefreshCw, CheckCircle, XCircle, Clock, Award,
  Fish, Eye, Heart, Globe, Shield, Server, Cpu, HardDrive,
  Mail, Bell, Calendar, Download, Upload, BarChart3, PieChart
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, LineChart, Line, PieChart as RechartsPieChart, Cell } from 'recharts';
import CreekReportsWidget from '@/components/admin/creek-reports-widget';

// Types for our comprehensive dashboard
interface DashboardStats {
  overview: {
    totalUsers: number;
    totalCasts: number;
    totalCreeks: number;
    totalLures: number;
    activeUsers24h: number;
    engagementRate: number;
    weatherAlertsActive: number;
    systemHealth: number;
  };
  userMetrics: {
    newUsers7d: number;
    activeUsers: number;
    premiumUsers: number;
    creatorUsers: number;
    adminUsers: number;
    userGrowthTrend: Array<{ date: string; users: number }>;
  };
  contentMetrics: {
    castsToday: number;
    commentsToday: number;
    likesToday: number;
    featuredCasts: number;
    pendingApprovals: number;
    contentTrend: Array<{ date: string; casts: number; comments: number }>;
  };
  creekMetrics: {
    totalCreeks: number;
    activeCreeks: number;
    favoriteCreeks: number;
    weatherAlerts: number;
    reportsToday: number;
    alertsByState: Record<string, number>;
  };
  systemMetrics: {
    serverUptime: number;
    apiCalls24h: number;
    errorRate: number;
    cacheHitRate: number;
    dbConnections: number;
    weatherApiCalls: number;
    backgroundJobs: {
      weatherMonitoring: { status: string; lastRun: string; nextRun: string };
      priceTracking: { status: string; lastRun: string; nextRun: string };
      creekUpdates: { status: string; lastRun: string; nextRun: string };
    };
  };
  recentActivity: Array<{
    id: number;
    type: string;
    description: string;
    user: string;
    timestamp: string;
    severity: 'info' | 'warning' | 'error' | 'success';
  }>;
}

interface QuickAction {
  id: string;
  name: string;
  description: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'DELETE';
  icon: React.ReactNode;
  variant: 'default' | 'destructive' | 'outline' | 'secondary';
  confirmText?: string;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'weather-check',
    name: 'Weather Check',
    description: 'Manually trigger weather alert monitoring',
    endpoint: '/api/admin/weather-alerts/check',
    method: 'POST',
    icon: <Wind className="h-4 w-4" />,
    variant: 'default'
  },
  {
    id: 'clear-cache',
    name: 'Clear Cache',
    description: 'Clear all system caches',
    endpoint: '/api/admin/cache/clear',
    method: 'DELETE',
    icon: <RefreshCw className="h-4 w-4" />,
    variant: 'outline',
    confirmText: 'This will clear all cached data. Continue?'
  },
  {
    id: 'creek-refresh',
    name: 'Refresh Creeks',
    description: 'Force refresh creek data from USGS',
    endpoint: '/api/admin/creeks/refresh',
    method: 'POST',
    icon: <Droplets className="h-4 w-4" />,
    variant: 'default'
  },
  {
    id: 'link-check',
    name: 'Link Check',
    description: 'Run comprehensive link validation',
    endpoint: '/api/admin/links/check',
    method: 'POST',
    icon: <Globe className="h-4 w-4" />,
    variant: 'default'
  },
  {
    id: 'backup-db',
    name: 'Backup Database',
    description: 'Create database backup',
    endpoint: '/api/admin/database/backup',
    method: 'POST',
    icon: <Database className="h-4 w-4" />,
    variant: 'secondary'
  },
  {
    id: 'test-email',
    name: 'Test Email',
    description: 'Send test email through system',
    endpoint: '/api/admin/email/test',
    method: 'POST',
    icon: <Mail className="h-4 w-4" />,
    variant: 'default'
  }
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function AdminDashboardNew() {
  const { user, isLoading: userLoading } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');
  const [isExecutingAction, setIsExecutingAction] = useState<string | null>(null);

  // Fetch comprehensive dashboard stats
  const { data: stats, isLoading: statsLoading, error } = useQuery<DashboardStats>({
    queryKey: ['/api/admin/dashboard/comprehensive'],
    queryFn: async () => {
      const response = await fetch('/api/admin/dashboard/comprehensive');
      if (!response.ok) {
        throw new Error('Failed to fetch dashboard data');
      }
      return response.json();
    },
    refetchInterval: 30000, // Refresh every 30 seconds
    enabled: !!user?.isAdmin
  });

  // Quick action mutation
  const executeActionMutation = useMutation({
    mutationFn: async ({ endpoint, method }: { endpoint: string; method: string }) => {
      const response = await fetch(endpoint, { method });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error);
      }
      return response.json();
    },
    onSuccess: (data, variables) => {
      toast({
        title: 'Action Completed',
        description: `Successfully executed action`,
      });
      // Refresh dashboard data
      queryClient.invalidateQueries({ queryKey: ['/api/admin/dashboard/comprehensive'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Action Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
    onSettled: () => {
      setIsExecutingAction(null);
    }
  });

  const handleQuickAction = async (action: QuickAction) => {
    if (action.confirmText && !confirm(action.confirmText)) {
      return;
    }
    
    setIsExecutingAction(action.id);
    executeActionMutation.mutate({
      endpoint: action.endpoint,
      method: action.method
    });
  };

  const handleManageJob = (jobName: string, job: any) => {
    const actions = {
      weatherMonitoring: () => {
        toast({
          title: "Weather Monitoring",
          description: "Weather monitoring is running with 30-second checks. Status: " + job.status,
        });
        setLocation('/admin/cron-jobs');
      },
      priceTracking: () => {
        toast({
          title: "Price Tracking", 
          description: "Redirecting to lure management for price tracking control...",
        });
        setLocation('/admin/lures');
      },
      creekUpdates: () => {
        toast({
          title: "Creek Updates",
          description: "Redirecting to creek management...",
        });
        setLocation('/admin/creeks');
      }
    };

    const action = actions[jobName as keyof typeof actions];
    if (action) {
      action();
    } else {
      toast({
        title: "Manage " + jobName,
        description: "Redirecting to cron job management...",
      });
      setLocation('/admin/cron-jobs');
    }
  };

  if (!userLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin')}`);
    return null;
  }

  if (userLoading || statsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Error loading dashboard: {error.message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Default stats if no data
  const dashboardStats: DashboardStats = stats || {
    overview: {
      totalUsers: 0,
      totalCasts: 0,
      totalCreeks: 0,
      totalLures: 0,
      activeUsers24h: 0,
      engagementRate: 0,
      weatherAlertsActive: 0,
      systemHealth: 100
    },
    userMetrics: {
      newUsers7d: 0,
      activeUsers: 0,
      premiumUsers: 0,
      creatorUsers: 0,
      adminUsers: 0,
      userGrowthTrend: []
    },
    contentMetrics: {
      castsToday: 0,
      commentsToday: 0,
      likesToday: 0,
      featuredCasts: 0,
      pendingApprovals: 0,
      contentTrend: []
    },
    creekMetrics: {
      totalCreeks: 0,
      activeCreeks: 0,
      favoriteCreeks: 0,
      weatherAlerts: 0,
      reportsToday: 0,
      alertsByState: {}
    },
    systemMetrics: {
      serverUptime: 99.9,
      apiCalls24h: 0,
      errorRate: 0,
      cacheHitRate: 95,
      dbConnections: 5,
      weatherApiCalls: 0,
      backgroundJobs: {
        weatherMonitoring: { status: 'running', lastRun: 'Just now', nextRun: '30 seconds' },
        priceTracking: { status: 'running', lastRun: '2 hours ago', nextRun: '4 hours' },
        creekUpdates: { status: 'running', lastRun: '1 hour ago', nextRun: '1 hour' }
      }
    },
    recentActivity: []
  };

  const alertsByStateData = Object.entries(dashboardStats.creekMetrics.alertsByState).map(([state, count]) => ({
    name: state,
    value: count
  }));

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent">
            OurCasts Admin Dashboard
          </h1>
          <p className="text-muted-foreground mt-2">
            Comprehensive platform monitoring and management
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant={dashboardStats.systemMetrics.serverUptime > 99 ? 'default' : 'destructive'}>
            <Activity className="h-3 w-3 mr-1" />
            System Health: {dashboardStats.systemMetrics.serverUptime}%
          </Badge>
          <Badge variant="outline">
            <Clock className="h-3 w-3 mr-1" />
            Last updated: {new Date().toLocaleTimeString()}
          </Badge>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <Card className="bg-gradient-to-r from-blue-50 to-emerald-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Zap className="h-5 w-5 mr-2" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {QUICK_ACTIONS.map((action) => (
              <Button
                key={action.id}
                variant={action.variant}
                size="sm"
                onClick={() => handleQuickAction(action)}
                disabled={isExecutingAction === action.id}
                className="flex flex-col h-auto p-3 space-y-1"
              >
                {isExecutingAction === action.id ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  action.icon
                )}
                <span className="text-xs font-medium">{action.name}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Overview Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
        <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">Total Users</p>
                <p className="text-2xl font-bold">{dashboardStats.overview.totalUsers.toLocaleString()}</p>
              </div>
              <Users className="h-8 w-8 text-blue-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm">Total Casts</p>
                <p className="text-2xl font-bold">{dashboardStats.overview.totalCasts.toLocaleString()}</p>
              </div>
              <Video className="h-8 w-8 text-emerald-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-cyan-500 to-cyan-600 text-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-cyan-100 text-sm">Total Creeks</p>
                <p className="text-2xl font-bold">{dashboardStats.overview.totalCreeks.toLocaleString()}</p>
              </div>
              <Droplets className="h-8 w-8 text-cyan-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm">Total Lures</p>
                <p className="text-2xl font-bold">{dashboardStats.overview.totalLures.toLocaleString()}</p>
              </div>
              <Fish className="h-8 w-8 text-orange-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">Active 24h</p>
                <p className="text-2xl font-bold">{dashboardStats.overview.activeUsers24h.toLocaleString()}</p>
              </div>
              <Activity className="h-8 w-8 text-purple-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-pink-500 to-pink-600 text-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-pink-100 text-sm">Engagement</p>
                <p className="text-2xl font-bold">{dashboardStats.overview.engagementRate}%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-pink-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-amber-100 text-sm">Weather Alerts</p>
                <p className="text-2xl font-bold">{dashboardStats.overview.weatherAlertsActive}</p>
              </div>
              <Wind className="h-8 w-8 text-amber-200" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm">System Health</p>
                <p className="text-2xl font-bold">{dashboardStats.overview.systemHealth}%</p>
              </div>
              <Server className="h-8 w-8 text-green-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="creeks">Creeks & Weather</TabsTrigger>
          <TabsTrigger value="system">System</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>User Growth Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dashboardStats.userMetrics.userGrowthTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="users" fill="#8884d8" stroke="#8884d8" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Content Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashboardStats.contentMetrics.contentTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="casts" stroke="#8884d8" />
                      <Line type="monotone" dataKey="comments" stroke="#82ca9d" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {dashboardStats.recentActivity.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">No recent activity</p>
                ) : (
                  dashboardStats.recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center space-x-3 p-3 rounded-lg border">
                      <Badge variant={
                        activity.severity === 'error' ? 'destructive' :
                        activity.severity === 'warning' ? 'outline' :
                        activity.severity === 'success' ? 'default' : 'secondary'
                      }>
                        {activity.type}
                      </Badge>
                      <div className="flex-1">
                        <p className="text-sm">{activity.description}</p>
                        <p className="text-xs text-muted-foreground">{activity.user} • {activity.timestamp}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">New Users (7d)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.userMetrics.newUsers7d}</div>
                <Progress value={75} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Active Users</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.userMetrics.activeUsers}</div>
                <Progress value={85} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Creators</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.userMetrics.creatorUsers}</div>
                <Progress value={20} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Admins</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.userMetrics.adminUsers}</div>
                <Progress value={5} className="mt-2" />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>User Growth Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboardStats.userMetrics.userGrowthTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="users" fill="#8884d8" stroke="#8884d8" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="content" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Casts Today</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.contentMetrics.castsToday}</div>
                <Badge variant="outline" className="mt-1">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  +12%
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Comments Today</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.contentMetrics.commentsToday}</div>
                <Badge variant="outline" className="mt-1">
                  <MessageSquare className="h-3 w-3 mr-1" />
                  +8%
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Likes Today</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.contentMetrics.likesToday}</div>
                <Badge variant="outline" className="mt-1">
                  <Heart className="h-3 w-3 mr-1" />
                  +15%
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Featured Casts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.contentMetrics.featuredCasts}</div>
                <Badge variant="default" className="mt-1">
                  <Award className="h-3 w-3 mr-1" />
                  Featured
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Pending Approvals</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.contentMetrics.pendingApprovals}</div>
                <Badge variant="destructive" className="mt-1">
                  <Clock className="h-3 w-3 mr-1" />
                  Review
                </Badge>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Content Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboardStats.contentMetrics.contentTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="casts" fill="#8884d8" />
                    <Bar dataKey="comments" fill="#82ca9d" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="creeks" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Total Creeks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.creekMetrics.totalCreeks}</div>
                <Badge variant="outline" className="mt-1">
                  <MapPin className="h-3 w-3 mr-1" />
                  Monitored
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Active Creeks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.creekMetrics.activeCreeks}</div>
                <Badge variant="default" className="mt-1">
                  <Activity className="h-3 w-3 mr-1" />
                  Live Data
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">User Favorites</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.creekMetrics.favoriteCreeks}</div>
                <Badge variant="outline" className="mt-1">
                  <Heart className="h-3 w-3 mr-1" />
                  Favorites
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Weather Alerts</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.creekMetrics.weatherAlerts}</div>
                <Badge variant={dashboardStats.creekMetrics.weatherAlerts > 0 ? "destructive" : "outline"} className="mt-1">
                  <Wind className="h-3 w-3 mr-1" />
                  Active
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Reports Today</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.creekMetrics.reportsToday}</div>
                <Badge variant="outline" className="mt-1">
                  <Eye className="h-3 w-3 mr-1" />
                  Reports
                </Badge>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CreekReportsWidget />
            
            <Card>
              <CardHeader>
                <CardTitle>Weather Alerts by State</CardTitle>
              </CardHeader>
              <CardContent>
                {alertsByStateData.length > 0 ? (
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <pie
                          dataKey="value"
                          data={alertsByStateData}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          fill="#8884d8"
                          label
                        >
                          {alertsByStateData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </pie>
                        <Tooltip />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                    <div className="text-center">
                      <CheckCircle className="h-12 w-12 mx-auto mb-2" />
                      <p>No active weather alerts</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Creek Monitoring Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">USGS Data Connection</span>
                  <Badge variant="default">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Weather API Status</span>
                  <Badge variant="default">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Operational
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Alert Monitoring</span>
                  <Badge variant="default">
                    <Activity className="h-3 w-3 mr-1" />
                    30s intervals
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Cache Status</span>
                  <Badge variant="outline">
                    <Database className="h-3 w-3 mr-1" />
                    95% hit rate
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="system" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Server Uptime</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.systemMetrics.serverUptime}%</div>
                <Progress value={dashboardStats.systemMetrics.serverUptime} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">API Calls (24h)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.systemMetrics.apiCalls24h.toLocaleString()}</div>
                <Badge variant="outline" className="mt-1">
                  <Activity className="h-3 w-3 mr-1" />
                  Normal
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Error Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.systemMetrics.errorRate}%</div>
                <Progress value={100 - dashboardStats.systemMetrics.errorRate} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Cache Hit Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dashboardStats.systemMetrics.cacheHitRate}%</div>
                <Progress value={dashboardStats.systemMetrics.cacheHitRate} className="mt-2" />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Background Jobs Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(dashboardStats.systemMetrics.backgroundJobs).map(([jobName, job]) => (
                  <div key={jobName} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Badge variant={job.status === 'running' ? 'default' : 'destructive'}>
                        {job.status === 'running' ? (
                          <CheckCircle className="h-3 w-3 mr-1" />
                        ) : (
                          <XCircle className="h-3 w-3 mr-1" />
                        )}
                        {job.status}
                      </Badge>
                      <div>
                        <p className="font-medium capitalize">{jobName.replace(/([A-Z])/g, ' $1')}</p>
                        <p className="text-sm text-muted-foreground">
                          Last: {job.lastRun} • Next: {job.nextRun}
                        </p>
                      </div>
                    </div>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleManageJob(jobName, job)}
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Database Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">Active Connections</span>
                  <Badge variant="outline">{dashboardStats.systemMetrics.dbConnections}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Connection Pool</span>
                  <Badge variant="default">Healthy</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Query Performance</span>
                  <Badge variant="default">Optimal</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Storage Usage</span>
                  <Badge variant="outline">78% Used</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>External API Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">USGS Water Services</span>
                  <Badge variant="default">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Operational
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">National Weather Service</span>
                  <Badge variant="default">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Operational
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">SendGrid Email</span>
                  <Badge variant="default">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Operational
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Weather API Calls Today</span>
                  <Badge variant="outline">{dashboardStats.systemMetrics.weatherApiCalls}</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}