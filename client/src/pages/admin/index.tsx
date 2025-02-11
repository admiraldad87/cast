import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import { Card } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { format } from 'date-fns';
import { Users, Cast, ThumbsUp, Activity } from 'lucide-react';

// Define types for our statistics
interface StatisticEntry {
  date: string;
  totalUsers: number;
  activeUsers: number;
  totalCasts: number;
  totalCreators: number;
  totalLikes: number;
  totalComments: number;
  engagementRate: number;
}

interface TopCategories {
  [key: string]: number;
}

interface CurrentStats {
  totalUsers: number;
  totalCasts: number;
  totalLikes: number;
  totalComments: number;
  activeUsers: number;
  engagementRate: number;
  topCategories: TopCategories;
  sevenDayGrowth: {
    users: number;
    casts: number;
  };
  fourteenDayGrowth: {
    users: number;
    casts: number;
  };
}

interface Statistics {
  current: CurrentStats;
  historical: StatisticEntry[];
}

export default function AdminPage() {
  const { user, isLoading: userLoading } = useUser();
  const [, setLocation] = useLocation();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/admin/statistics/current'],
    refetchInterval: 300000, // Refresh every 5 minutes
  });

  const { data: bassCoinsStats, isLoading: bassCoinsLoading, error: bassCoinsError } = useQuery({
    queryKey: ['/api/admin/bass-coins/stats'],
    refetchInterval: 300000,
  });

  // Use current stats or fallback to default values
  const current = stats?.current || {
    totalUsers: 0,
    totalCasts: 0,
    totalLikes: 0,
    totalComments: 0,
    activeUsers: 0,
    engagementRate: 0,
    topCategories: {},
  };

  // Calculate growth separately since it's not in the API response
  const calculateGrowth = (current: number, historical: number) => {
    if (!historical) return 0;
    return ((current - historical) / historical * 100).toFixed(1);
  };

  const sevenDayGrowth = {
    users: 0,
    casts: 0
  };

  const fourteenDayGrowth = {
    users: 0,
    casts: 0
  };

  const formattedEarnings = bassCoinsStats?.dailyEarnings?.map(entry => ({
    date: format(new Date(entry.date), 'MMM dd'),
    total: Number(entry.total)
  })) || [];

  // Redirect non-admin users
  if (!userLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin')}`);
    return null;
  }

  if (userLoading || statsLoading || bassCoinsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (bassCoinsError) {
    return <div>Error loading Bass Coins stats: {bassCoinsError.message}</div>;
  }


  const defaultStats = {
    totalUsers: 0,
    totalCasts: 0,
    totalLikes: 0,
    totalComments: 0,
    activeUsers: 0,
    engagementRate: 0,
    topCategories: {},
    sevenDayGrowth: { users: 0, casts: 0 },
    fourteenDayGrowth: { users: 0, casts: 0 }
  };

  // Format historical data for charts if available
  const formattedHistorical = stats?.historicalStats ? stats.historicalStats.map((entry: StatisticEntry) => ({
    ...entry,
    date: format(new Date(entry.date), 'MMM dd'),
  })) : [];

  // Calculate growth rates
  const getGrowthRate = (current: number, historical: number) => {
    if (!historical) return 0;
    return ((current - historical) / historical * 100).toFixed(1);
  };

  const sevenDayGrowth = currentStats.sevenDayGrowth || { users: 0, casts: 0 };
  const fourteenDayGrowth = currentStats.fourteenDayGrowth || { users: 0, casts: 0 };

  return (
    <div className="space-y-6 p-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Total Users</h3>
            <Users className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-semibold">{currentStats.totalUsers}</p>
            <div className="flex items-center mt-2 space-x-2">
              <span className="text-sm text-muted-foreground">7d:</span>
              <span className={`text-sm ${Number(currentStats.sevenDayGrowth.users) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {currentStats.sevenDayGrowth.users} new
              </span>
              <span className="text-sm text-muted-foreground">14d:</span>
              <span className={`text-sm ${Number(currentStats.fourteenDayGrowth.users) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {currentStats.fourteenDayGrowth.users} new
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Total Casts</h3>
            <Cast className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-semibold">{currentStats.totalCasts}</p>
            <div className="flex items-center mt-2 space-x-2">
              <span className="text-sm text-muted-foreground">7d:</span>
              <span className={`text-sm ${Number(sevenDayGrowth.casts) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {sevenDayGrowth.casts} new
              </span>
              <span className="text-sm text-muted-foreground">14d:</span>
              <span className={`text-sm ${Number(fourteenDayGrowth.casts) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {fourteenDayGrowth.casts} new
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Engagement Rate</h3>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-semibold">{currentStats.engagementRate}%</p>
            <p className="text-sm text-muted-foreground mt-2">
              {currentStats.activeUsers} active users today
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-muted-foreground">Total Likes</h3>
            <ThumbsUp className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="mt-2">
            <p className="text-2xl font-semibold">{currentStats.totalLikes}</p>
            <p className="text-sm text-muted-foreground mt-2">
              {currentStats.totalComments} total comments
            </p>
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4">User Growth</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedHistorical}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="totalUsers" 
                  stroke="#2563eb" 
                  strokeWidth={2}
                  name="Total Users"
                />
                <Line 
                  type="monotone" 
                  dataKey="activeUsers" 
                  stroke="#16a34a" 
                  strokeWidth={2}
                  name="Active Users"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4">Content Growth</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedHistorical}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="totalCasts" 
                  stroke="#dc2626" 
                  strokeWidth={2}
                  name="Total Casts"
                />
                <Line 
                  type="monotone" 
                  dataKey="totalCreators" 
                  stroke="#9333ea" 
                  strokeWidth={2}
                  name="Total Creators"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4">Engagement Metrics</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedHistorical}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="totalLikes" 
                  stroke="#f59e0b" 
                  strokeWidth={2}
                  name="Total Likes"
                />
                <Line 
                  type="monotone" 
                  dataKey="totalComments" 
                  stroke="#0891b2" 
                  strokeWidth={2}
                  name="Total Comments"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4">Top Categories</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={Object.entries(currentStats.topCategories || {}).map(([name, count]) => ({
                  name,
                  count,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" name="Content Count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bass Coins Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4">Bass Coins Leaderboard</h3>
          <div className="space-y-4">
            {bassCoinsStats?.topEarners?.map((user, index) => (
              <div key={user.userId} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground w-6">{index + 1}.</span>
                  <span>{user.username}</span>
                </div>
                <div className="flex items-center gap-2">
                  {/* Assuming Coins is a component you have defined elsewhere */}
                  {/* <Coins className="h-4 w-4" /> */}
                  <span>{Number(user.total).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4">Bass Coins Earnings (30 Days)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedEarnings}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#2563eb"
                  strokeWidth={2}
                  name="Total Earnings"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}