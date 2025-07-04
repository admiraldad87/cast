import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-user";
import { useLocation } from "wouter";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { Users, Video, ThumbsUp, MessageSquare, TrendingUp } from "lucide-react";
import TestEmailComponent from "@/components/admin/test-email";
import { DebugStats } from '@/components/admin/debug-stats';
import LinkChecker from '@/components/admin/link-checker';

interface CurrentStats {
  totalUsers: number;
  totalCasts: number;
  totalLikes: number;
  totalComments: number;
  activeUsers: number;
  engagementRate: number;
  topCategories: Record<string, number>;
  sevenDayGrowth: { users: number; casts: number };
  fourteenDayGrowth: { users: number; casts: number };
}

interface StatisticEntry {
  date: string;
  users: number;
  casts: number;
  likes: number;
  comments: number;
}

interface Statistics {
  current: CurrentStats;
  historical: StatisticEntry[];
}

export default function AdminPage() {
  const { user, isLoading: userLoading } = useUser();
  const [, setLocation] = useLocation();

  const {
    data: stats,
    isLoading: statsLoading,
    error,
  } = useQuery<Statistics>({
    queryKey: ["/api/admin/statistics/current"],
    queryFn: async () => {
      const response = await fetch("/api/admin/statistics/current");
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Failed to fetch statistics:", errorText);
        throw new Error("Failed to fetch statistics. Check console for details.");
      }
      return response.json();
    },
    refetchInterval: 300000,
  });

  if (!userLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent("/admin")}`);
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
      <div className="text-red-600">
        <p>Error loading statistics: {error.message}</p>
      </div>
    );
  }

  const defaultStats: Statistics = {
    current: {
      totalUsers: 0,
      totalCasts: 0,
      totalLikes: 0,
      totalComments: 0,
      activeUsers: 0,
      engagementRate: 0,
      topCategories: {},
      sevenDayGrowth: { users: 0, casts: 0 },
      fourteenDayGrowth: { users: 0, casts: 0 },
    },
    historical: [],
  };

  const { current } = stats || defaultStats;

  // Transform topCategories for chart
  const categoryData = Object.entries(current.topCategories).map(([name, count]) => ({
    name,
    count,
  }));

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-3xl font-bold mb-8">Analytics Dashboard</h2>

      {/* Social Login Restriction Notice */}
      <Card className="bg-amber-50 border-amber-300 mb-8">
        <CardHeader className="pb-2">
          <CardTitle className="text-amber-800 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
              <line x1="12" y1="9" x2="12" y2="13"></line>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
            Temporary Social Login Restriction in Place
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-amber-700 mb-2">
            Social login buttons (Google, Facebook) are currently hidden from regular users and only visible to administrators.
          </p>
          <p className="text-amber-700 mb-2">
            This is a temporary measure as requested. Remember to remove this restriction when appropriate by updating the auth-page.tsx file.
          </p>
        </CardContent>
      </Card>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-white/50 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{current.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              +{current.sevenDayGrowth.users} this week
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/50 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Casts</CardTitle>
            <Video className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{current.totalCasts}</div>
            <p className="text-xs text-muted-foreground">
              +{current.sevenDayGrowth.casts} this week
            </p>
          </CardContent>
        </Card>

        <Card className="bg-white/50 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Likes</CardTitle>
            <ThumbsUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{current.totalLikes}</div>
          </CardContent>
        </Card>

        <Card className="bg-white/50 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Engagement Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{current.engagementRate}%</div>
            <p className="text-xs text-muted-foreground">
              {current.activeUsers} active users
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Top Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Growth Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={[
                    { name: "14 Days", users: current.fourteenDayGrowth.users },
                    { name: "7 Days", users: current.sevenDayGrowth.users },
                    { name: "Current", users: current.activeUsers },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="users" fill="#82ca9d" stroke="#82ca9d" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Email Testing Section */}
      <div className="mt-6">
        <h3 className="text-xl font-bold mb-4">Email Configuration</h3>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <TestEmailComponent />
          </div>
        </div>
      </div>

      {/* Link Checker Section */}
      <div className="mt-6">
        <h3 className="text-xl font-bold mb-4">Link Monitoring</h3>
        <LinkChecker />
      </div>

      <div className="border-t mt-8 pt-8">
          <DebugStats />
        </div>
    </div>
  );
}