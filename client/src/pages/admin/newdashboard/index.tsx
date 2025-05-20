import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { 
  Users, 
  FileText, 
  ShoppingBag, 
  BarChart3,
  TrendingUp,
  ChevronRight,
  MessageSquare,
  Award,
  Calendar
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

// Card data for quick stats
const statCards = [
  {
    title: 'Total Users',
    value: '3,248',
    change: '+12%',
    icon: <Users className="h-5 w-5" />,
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300'
  },
  {
    title: 'Content Pieces',
    value: '1,423',
    change: '+5.3%',
    icon: <FileText className="h-5 w-5" />,
    color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/20 dark:text-purple-300'
  },
  {
    title: 'Product Sales',
    value: '$32.5k',
    change: '+2.4%',
    icon: <ShoppingBag className="h-5 w-5" />,
    color: 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300'
  },
  {
    title: 'Page Views',
    value: '938k',
    change: '+18.7%',
    icon: <BarChart3 className="h-5 w-5" />,
    color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300'
  }
];

// Recent user data for activity feed
const recentUsers = [
  {
    id: 1,
    name: 'John Smith',
    avatar: '',
    action: 'signed up',
    time: '2 hours ago',
    location: 'Tampa, FL'
  },
  {
    id: 2,
    name: 'Sarah Johnson',
    avatar: '',
    action: 'created a new post',
    time: '4 hours ago',
    location: 'Cincinnati, OH'
  },
  {
    id: 3,
    name: 'Michael Davis',
    avatar: '',
    action: 'left a comment',
    time: '6 hours ago',
    location: 'Cleveland, OH'
  },
  {
    id: 4,
    name: 'Jessica Taylor',
    avatar: '',
    action: 'submitted a creek report',
    time: '8 hours ago',
    location: 'Pittsburgh, PA'
  }
];

// Recent content for the activity feed
const recentContent = [
  {
    id: 1,
    title: 'Winter Trout Fishing Guide',
    type: 'Blog Post',
    creator: 'Fishing Pro',
    status: 'published',
    views: 345,
    time: '1 day ago'
  },
  {
    id: 2,
    title: 'Top 5 Bass Lures for 2025',
    type: 'Video',
    creator: 'Bass Master',
    status: 'published',
    views: 1200,
    time: '2 days ago'
  },
  {
    id: 3,
    title: 'Conservation Efforts in Ohio Rivers',
    type: 'Article',
    creator: 'Conservation Team',
    status: 'review',
    views: 0,
    time: '3 days ago'
  }
];

/**
 * Dashboard component for the new admin interface
 * Features mobile-app inspired UI with cards, tabs, and activity feeds
 */
const NewAdminDashboard: React.FC = () => {
  // Fetch actual stats - use our API endpoints when ready
  const { data: statsData, isLoading, error } = useQuery({
    queryKey: ['/api/admin/dashboard/stats'],
    retry: 1,
    refetchOnWindowFocus: false,
    enabled: false // Disable for now while we build UI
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
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-3xl font-bold">Welcome back</h1>
                <p className="text-muted-foreground">
                  Here's what's happening with your platform today
                </p>
              </div>
              <Button className="hidden md:flex">
                <Calendar className="mr-2 h-4 w-4" />
                Generate Report
              </Button>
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
              {statCards.map((card, index) => (
                <motion.div key={index} variants={itemVariants}>
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        {card.title}
                      </CardTitle>
                      <div className={`p-2 rounded-full ${card.color}`}>
                        {card.icon}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{card.value}</div>
                      <p className="text-xs text-muted-foreground flex items-center">
                        <span className="text-green-500 flex items-center mr-1">
                          <TrendingUp className="h-3 w-3 mr-1" />
                          {card.change}
                        </span>
                        from last month
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </motion.section>

          {/* Activity Tabs */}
          <section>
            <Tabs defaultValue="users" className="w-full">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Recent Activity</h2>
                <TabsList>
                  <TabsTrigger value="users">Users</TabsTrigger>
                  <TabsTrigger value="content">Content</TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="users" className="mt-0">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-md">Latest User Activity</CardTitle>
                    <CardDescription>
                      {recentUsers.length} users active in the past 24 hours
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {recentUsers.map(user => (
                        <div key={user.id} className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <Avatar>
                              <AvatarImage src={user.avatar} />
                              <AvatarFallback>{user.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">{user.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {user.action} • {user.time}
                              </p>
                            </div>
                          </div>
                          <Badge variant="outline">{user.location}</Badge>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex justify-center">
                      <Button variant="outline" size="sm" className="w-full">
                        View All Users
                        <ChevronRight className="ml-1 h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="content" className="mt-0">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-md">Latest Content</CardTitle>
                    <CardDescription>
                      Recently published and pending content
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {recentContent.map(content => (
                        <div key={content.id} className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center">
                              <p className="text-sm font-medium">{content.title}</p>
                              <Badge 
                                variant={content.status === 'published' ? 'default' : 'outline'}
                                className="ml-2"
                              >
                                {content.status}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {content.type} by {content.creator} • {content.time}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {content.status === 'published' && (
                              <div className="flex items-center">
                                <BarChart3 className="h-4 w-4 mr-1 text-muted-foreground" />
                                <span className="text-sm">{content.views}</span>
                              </div>
                            )}
                            <Button variant="ghost" size="icon">
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex justify-center">
                      <Button variant="outline" size="sm" className="w-full">
                        View All Content
                        <ChevronRight className="ml-1 h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </section>

          {/* Quick Actions */}
          <section>
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button variant="outline" className="h-auto flex-col py-4 px-5">
                <Users className="h-5 w-5 mb-1" />
                <span>Add User</span>
              </Button>
              <Button variant="outline" className="h-auto flex-col py-4 px-5">
                <FileText className="h-5 w-5 mb-1" />
                <span>New Post</span>
              </Button>
              <Button variant="outline" className="h-auto flex-col py-4 px-5">
                <ShoppingBag className="h-5 w-5 mb-1" />
                <span>Add Product</span>
              </Button>
              <Button variant="outline" className="h-auto flex-col py-4 px-5">
                <Award className="h-5 w-5 mb-1" />
                <span>Create Award</span>
              </Button>
            </div>
          </section>
          
          {/* Recent Comments */}
          <section>
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Comments</CardTitle>
                  <Badge variant="secondary">12 new</Badge>
                </div>
                <CardDescription>
                  Latest comments requiring moderation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="flex space-x-4">
                      <Avatar>
                        <AvatarFallback>U{i}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium">
                            User{i}
                          </p>
                          <span className="text-xs text-muted-foreground">
                            {i * 2} hours ago
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          This is a sample comment that would need moderation or attention from the administrators.
                        </p>
                        <div className="flex items-center space-x-2">
                          <Button variant="ghost" size="sm">
                            Approve
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex justify-center">
                  <Button variant="outline" size="sm" className="w-full">
                    View All Comments
                    <MessageSquare className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>
        </div>
      </AdminPageLoader>
    </NewDashboard>
  );
};

export default NewAdminDashboard;