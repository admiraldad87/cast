import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import AdminLayout from '@/components/admin/layout';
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

export default function AdminPage() {
  const { user, isLoading: userLoading } = useUser();
  const [, setLocation] = useLocation();

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/admin/statistics/current'],
    refetchInterval: 300000, // Refresh every 5 minutes
  });

  // Redirect non-admin users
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

  const { current, historical } = stats || { current: {}, historical: [] };

  // Format historical data for charts
  const formattedHistorical = historical.map((entry: any) => ({
    ...entry,
    date: format(new Date(entry.date), 'MMM dd'),
  }));

  // Calculate percentage changes
  const getPercentageChange = (current: number, previous: number) => {
    if (!previous) return 0;
    return ((current - previous) / previous * 100).toFixed(1);
  };

  const previousDay = historical[historical.length - 2] || {};
  const changes = {
    users: getPercentageChange(current.totalUsers, previousDay.totalUsers),
    casts: getPercentageChange(current.totalCasts, previousDay.totalCasts),
    creators: getPercentageChange(current.totalCreators, previousDay.totalCreators),
    likes: getPercentageChange(current.totalLikes, previousDay.totalLikes),
  };

  return (
    <div className="space-y-6 p-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="p-6">
          <h3 className="text-sm font-medium text-muted-foreground">Total Users</h3>
          <div className="mt-2 flex items-baseline">
            <p className="text-2xl font-semibold">{current.totalUsers}</p>
            <p className={`ml-2 text-sm ${Number(changes.users) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {changes.users}%
            </p>
          </div>
        </Card>
        <Card className="p-6">
          <h3 className="text-sm font-medium text-muted-foreground">Total Casts</h3>
          <div className="mt-2 flex items-baseline">
            <p className="text-2xl font-semibold">{current.totalCasts}</p>
            <p className={`ml-2 text-sm ${Number(changes.casts) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {changes.casts}%
            </p>
          </div>
        </Card>
        <Card className="p-6">
          <h3 className="text-sm font-medium text-muted-foreground">Total Creators</h3>
          <div className="mt-2 flex items-baseline">
            <p className="text-2xl font-semibold">{current.totalCreators}</p>
            <p className={`ml-2 text-sm ${Number(changes.creators) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {changes.creators}%
            </p>
          </div>
        </Card>
        <Card className="p-6">
          <h3 className="text-sm font-medium text-muted-foreground">Total Likes</h3>
          <div className="mt-2 flex items-baseline">
            <p className="text-2xl font-semibold">{current.totalLikes}</p>
            <p className={`ml-2 text-sm ${Number(changes.likes) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {changes.likes}%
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
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-lg font-medium mb-4">Daily Active Users</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={formattedHistorical}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line 
                  type="monotone" 
                  dataKey="activeUsers" 
                  stroke="#16a34a" 
                  strokeWidth={2}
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
                />
                <Line 
                  type="monotone" 
                  dataKey="totalCollections" 
                  stroke="#9333ea" 
                  strokeWidth={2}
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
                data={Object.entries(current.topCategories || {}).map(([name, count]) => ({
                  name,
                  count,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}