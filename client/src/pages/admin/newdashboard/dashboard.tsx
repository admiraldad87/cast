import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { Link } from 'wouter';
import { 
  Users, 
  FileText, 
  ShoppingBag, 
  Fish,
  BarChart2,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  Eye,
  MessageSquare,
  Award,
  Droplets,
  Clock,
  Calendar,
  Activity,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CircleUser,
  PieChart
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import NewDashboard from '@/components/admin/NewDashboard';
import AdminPageLoader from '@/components/admin/AdminPageLoader';

// Animation variants for staggered animations
const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  show: { y: 0, opacity: 1 }
};

// Sample data for analytics
const overviewStats = [
  {
    title: 'Total Users',
    value: '3,248',
    change: '+12%',
    trend: 'up',
    icon: <Users className="h-5 w-5" />,
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300'
  },
  {
    title: 'Casts Created',
    value: '845',
    change: '+5.3%',
    trend: 'up',
    icon: <Fish className="h-5 w-5" />,
    color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300'
  },
  {
    title: 'Creek Reports',
    value: '634',
    change: '+2.4%',
    trend: 'up',
    icon: <Droplets className="h-5 w-5" />,
    color: 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300'
  },
  {
    title: 'Page Views',
    value: '938k',
    change: '-3.2%',
    trend: 'down',
    icon: <Eye className="h-5 w-5" />,
    color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300'
  }
];

// Sample user data for activity feed
const recentUserActivity = [
  {
    id: 1,
    name: 'John Smith',
    username: 'johnsmith',
    avatar: '',
    action: 'created a new cast',
    time: '2 hours ago',
    location: 'Tampa, FL'
  },
  {
    id: 2,
    name: 'Sarah Johnson',
    username: 'sarahj',
    avatar: '',
    action: 'submitted a creek report',
    time: '4 hours ago',
    location: 'Cincinnati, OH'
  },
  {
    id: 3,
    name: 'Michael Davis',
    username: 'mdavis',
    avatar: '',
    action: 'left a comment',
    time: '6 hours ago',
    location: 'Cleveland, OH'
  },
  {
    id: 4,
    name: 'Jessica Taylor',
    username: 'jtaylor',
    avatar: '',
    action: 'earned a Bass Coins badge',
    time: '8 hours ago',
    location: 'Pittsburgh, PA'
  }
];

// Sample traffic data for charts
const trafficData = [
  { name: 'Sun', visits: 4000, views: 2400 },
  { name: 'Mon', visits: 3000, views: 1398 },
  { name: 'Tue', visits: 2000, views: 9800 },
  { name: 'Wed', visits: 2780, views: 3908 },
  { name: 'Thu', visits: 1890, views: 4800 },
  { name: 'Fri', visits: 2390, views: 3800 },
  { name: 'Sat', visits: 3490, views: 4300 },
];

// Sample distribution data for pie chart
const contentDistribution = [
  { name: 'Casts', value: 40 },
  { name: 'Creek Reports', value: 30 },
  { name: 'Comments', value: 20 },
  { name: 'Collections', value: 10 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

// Sample creek popularity data
const popularCreeks = [
  { 
    id: 1, 
    name: 'Grand River near Painesville, OH', 
    usgsId: '04212100',
    reports: 145,
    views: 1245,
    trend: 'up'
  },
  { 
    id: 2, 
    name: 'Paint Creek near Bainbridge, OH', 
    usgsId: '03232470',
    reports: 98,
    views: 876,
    trend: 'down'
  },
  { 
    id: 3, 
    name: 'Scioto River at Chillicothe, OH', 
    usgsId: '03231500',
    reports: 87,
    views: 762,
    trend: 'up'
  },
  { 
    id: 4, 
    name: 'Paint Creek near Bourneville, OH', 
    usgsId: '03234000',
    reports: 76,
    views: 645,
    trend: 'up'
  },
  { 
    id: 5, 
    name: 'Paint Creek at Chillicothe, OH', 
    usgsId: '03234300',
    reports: 65,
    views: 543,
    trend: 'down'
  }
];

// Sample unread notifications
const unreadNotifications = [
  {
    id: 1,
    type: 'verification',
    title: 'Creator Verification Request',
    message: 'New verification request from user BassHunter75',
    time: '1 hour ago'
  },
  {
    id: 2,
    type: 'report',
    title: 'Content Report',
    message: 'A cast has been flagged for inappropriate content',
    time: '3 hours ago'
  },
  {
    id: 3,
    type: 'alert',
    title: 'System Alert',
    message: 'Database backup completed successfully',
    time: '5 hours ago'
  },
  {
    id: 4,
    type: 'verification',
    title: 'Creator Verification Request',
    message: 'New verification request from user FishFinder22',
    time: '8 hours ago'
  }
];

// Sample recent events
const timelineEvents = [
  {
    id: 1,
    type: 'user',
    title: 'New User Registration',
    message: '18 new users registered today',
    time: '1 hour ago'
  },
  {
    id: 2,
    type: 'content',
    title: 'Content Creation',
    message: '8 new casts and 12 creek reports submitted',
    time: '3 hours ago'
  },
  {
    id: 3,
    type: 'system',
    title: 'System Update',
    message: 'Price scraper job completed successfully',
    time: '5 hours ago'
  },
  {
    id: 4,
    type: 'award',
    title: 'Awards Issued',
    message: '32 users received bass coins for activity',
    time: '6 hours ago'
  }
];

/**
 * StatCard - Component for displaying a statistic with trend indicator
 */
const StatCard = ({ stat }: { stat: typeof overviewStats[0] }) => (
  <motion.div variants={itemVariants}>
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">
          {stat.title}
        </CardTitle>
        <div className={`p-2 rounded-full ${stat.color}`}>
          {stat.icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{stat.value}</div>
        <p className="text-xs text-muted-foreground flex items-center">
          <span className={`flex items-center mr-1 ${
            stat.trend === 'up' 
              ? 'text-green-500' 
              : 'text-red-500'
          }`}>
            {stat.trend === 'up' 
              ? <TrendingUp className="h-3 w-3 mr-1" /> 
              : <TrendingDown className="h-3 w-3 mr-1" />
            }
            {stat.change}
          </span>
          from last month
        </p>
      </CardContent>
    </Card>
  </motion.div>
);

/**
 * NotificationItem - Component for displaying a notification
 */
const NotificationItem = ({ notification }: { notification: typeof unreadNotifications[0] }) => {
  // Define notification icon based on type
  const getIcon = (type: string) => {
    switch (type) {
      case 'verification':
        return <CircleUser className="h-5 w-5 text-blue-500" />;
      case 'report':
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      case 'alert':
        return <BellRing className="h-5 w-5 text-yellow-500" />;
      default:
        return <BellRing className="h-5 w-5 text-gray-500" />;
    }
  };
  
  return (
    <div className="flex items-start space-x-4 py-3">
      <div className="p-2 rounded-full bg-muted">
        {getIcon(notification.type)}
      </div>
      <div className="flex-1 space-y-1">
        <p className="text-sm font-medium">{notification.title}</p>
        <p className="text-sm text-muted-foreground">{notification.message}</p>
        <p className="text-xs text-muted-foreground">{notification.time}</p>
      </div>
      <Button variant="ghost" size="icon" className="h-6 w-6">
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
};

// AlertCircle component for NotificationItem
const AlertCircle = ({ className }: { className: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    className={className}
  >
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

/**
 * TimelineEvent - Component for displaying a timeline event
 */
const TimelineEvent = ({ event }: { event: typeof timelineEvents[0] }) => {
  // Define event icon based on type
  const getIcon = (type: string) => {
    switch (type) {
      case 'user':
        return <Users className="h-5 w-5 text-blue-500" />;
      case 'content':
        return <FileText className="h-5 w-5 text-green-500" />;
      case 'system':
        return <Activity className="h-5 w-5 text-yellow-500" />;
      case 'award':
        return <Award className="h-5 w-5 text-purple-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };
  
  return (
    <div className="flex items-start space-x-4 py-3">
      <div className="p-2 rounded-full bg-muted">
        {getIcon(event.type)}
      </div>
      <div className="flex-1 space-y-1">
        <p className="text-sm font-medium">{event.title}</p>
        <p className="text-sm text-muted-foreground">{event.message}</p>
        <p className="text-xs text-muted-foreground">{event.time}</p>
      </div>
    </div>
  );
};

/**
 * Dashboard - Main admin dashboard component
 */
const Dashboard: React.FC = () => {
  // Fetch dashboard stats - disabled for now during UI development
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/admin/dashboard/stats'],
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: false 
  });
  
  return (
    <NewDashboard>
      <Helmet>
        <title>Admin Dashboard | OurCasts</title>
      </Helmet>

      <AdminPageLoader
        isLoading={false}
        isError={false}
        error={null}
        loadingMessage="Loading dashboard data..."
      >
        <div className="space-y-6">
          {/* Welcome section */}
          <section className="mb-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
              <div>
                <h1 className="text-3xl font-bold">Welcome back</h1>
                <p className="text-muted-foreground">
                  Here's what's happening with your platform today
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="hidden md:flex">
                  <Calendar className="mr-2 h-4 w-4" />
                  View Calendar
                </Button>
                <Button>
                  <PieChart className="mr-2 h-4 w-4" />
                  Generate Report
                </Button>
              </div>
            </div>
            
            {/* Date indicator */}
            <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 bg-secondary text-secondary-foreground">
              <Calendar className="mr-1 h-3 w-3" />
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </section>

          {/* Stats cards */}
          <motion.section
            variants={containerVariants}
            initial="hidden"
            animate="show"
          >
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {overviewStats.map((stat, index) => (
                <StatCard key={index} stat={stat} />
              ))}
            </div>
          </motion.section>

          {/* Charts section */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Traffic Chart */}
            <Card className="col-span-1">
              <CardHeader>
                <CardTitle>Site Traffic</CardTitle>
                <CardDescription>
                  Unique visits and page views over the past week
                </CardDescription>
              </CardHeader>
              <CardContent className="px-2">
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trafficData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="visits" 
                        stroke="#8884d8" 
                        strokeWidth={2} 
                        activeDot={{ r: 8 }} 
                      />
                      <Line 
                        type="monotone" 
                        dataKey="views" 
                        stroke="#82ca9d" 
                        strokeWidth={2} 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Content Distribution */}
            <Card className="col-span-1">
              <CardHeader>
                <CardTitle>Content Distribution</CardTitle>
                <CardDescription>
                  Breakdown of content types across the platform
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-80 flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={contentDistribution}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {contentDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Popular Creeks */}
          <Card>
            <CardHeader>
              <CardTitle>Popular Creeks</CardTitle>
              <CardDescription>
                Most viewed and reported creeks in the past 30 days
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="py-3 text-left font-medium">Creek Name</th>
                      <th className="py-3 text-left font-medium">USGS ID</th>
                      <th className="py-3 text-center font-medium">Reports</th>
                      <th className="py-3 text-center font-medium">Views</th>
                      <th className="py-3 text-center font-medium">Trend</th>
                      <th className="py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {popularCreeks.map(creek => (
                      <tr key={creek.id} className="border-b">
                        <td className="py-3 font-medium">{creek.name}</td>
                        <td className="py-3 text-muted-foreground">{creek.usgsId}</td>
                        <td className="py-3 text-center">{creek.reports}</td>
                        <td className="py-3 text-center">{creek.views}</td>
                        <td className="py-3 text-center">
                          {creek.trend === 'up' ? (
                            <Badge variant="outline" className="bg-green-100 text-green-800">
                              <TrendingUp className="h-3 w-3 mr-1" />
                              Rising
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-100 text-red-800">
                              <TrendingDown className="h-3 w-3 mr-1" />
                              Falling
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <Button variant="ghost" size="sm">
                            View Details
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end">
              <Button variant="outline" className="gap-1">
                View All Creeks
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardFooter>
          </Card>

          {/* Activity and Notifications */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* User Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent User Activity</CardTitle>
                <CardDescription>
                  Latest actions from users on the platform
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[350px] pr-4">
                  <div className="space-y-4">
                    {recentUserActivity.map(user => (
                      <div key={user.id} className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <Avatar>
                            <AvatarImage src={user.avatar} />
                            <AvatarFallback>{user.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">{user.name}</p>
                            <p className="text-xs text-muted-foreground">
                              @{user.username} • {user.action} • {user.time}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline">{user.location}</Badge>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
              <CardFooter className="flex justify-between">
                <p className="text-sm text-muted-foreground">{recentUserActivity.length} recent activities</p>
                <Button variant="outline" size="sm" className="gap-1">
                  View All Activity
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>

            {/* Notifications and Timeline */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle>System Updates</CardTitle>
                <CardDescription>
                  Recent notifications and events
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Tabs defaultValue="notifications">
                  <div className="border-b px-4">
                    <TabsList className="w-full justify-start rounded-none border-b-0 p-0">
                      <TabsTrigger
                        value="notifications"
                        className="rounded-none border-b-2 border-b-transparent py-3 data-[state=active]:border-b-primary data-[state=active]:shadow-none"
                      >
                        Notifications
                      </TabsTrigger>
                      <TabsTrigger
                        value="timeline"
                        className="rounded-none border-b-2 border-b-transparent py-3 data-[state=active]:border-b-primary data-[state=active]:shadow-none"
                      >
                        Timeline
                      </TabsTrigger>
                    </TabsList>
                  </div>
                  <TabsContent value="notifications" className="p-0">
                    <ScrollArea className="h-[350px]">
                      <div className="px-4 py-2">
                        {unreadNotifications.map(notification => (
                          <React.Fragment key={notification.id}>
                            <NotificationItem notification={notification} />
                            <Separator />
                          </React.Fragment>
                        ))}
                      </div>
                    </ScrollArea>
                  </TabsContent>
                  <TabsContent value="timeline" className="p-0">
                    <ScrollArea className="h-[350px]">
                      <div className="px-4 py-2">
                        {timelineEvents.map(event => (
                          <React.Fragment key={event.id}>
                            <TimelineEvent event={event} />
                            <Separator />
                          </React.Fragment>
                        ))}
                      </div>
                    </ScrollArea>
                  </TabsContent>
                </Tabs>
              </CardContent>
              <CardFooter className="flex justify-end">
                <Button variant="outline" size="sm" className="gap-1">
                  View All Notifications
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          </div>

          {/* Quick Actions */}
          <section className="mt-4">
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link to="/admin/dashboard/users">
                <Button variant="outline" className="h-auto w-full flex flex-col py-5 px-5 gap-2">
                  <Users className="h-5 w-5" />
                  <span>Manage Users</span>
                </Button>
              </Link>
              <Link to="/admin/dashboard/creator-requests">
                <Button variant="outline" className="h-auto w-full flex flex-col py-5 px-5 gap-2">
                  <Award className="h-5 w-5" />
                  <span>Creator Requests</span>
                </Button>
              </Link>
              <Link to="/admin/dashboard/lures">
                <Button variant="outline" className="h-auto w-full flex flex-col py-5 px-5 gap-2">
                  <ShoppingBag className="h-5 w-5" />
                  <span>Product Tracker</span>
                </Button>
              </Link>
              <Link to="/admin/dashboard/analytics">
                <Button variant="outline" className="h-auto w-full flex flex-col py-5 px-5 gap-2">
                  <BarChart2 className="h-5 w-5" />
                  <span>Export Analytics</span>
                </Button>
              </Link>
            </div>
          </section>
        </div>
      </AdminPageLoader>
    </NewDashboard>
  );
};

export default Dashboard;