import { useUser } from '@/hooks/use-user';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Users, Cast, Collection, Eye, ThumbsUp, MessageSquare } from 'lucide-react';
import { Card } from '@/components/ui/card';


interface LiveStats {
  totalUsers: number;
  totalCasts: number;
  totalCollections: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  activeUsers24h: number;
  changes: {
    sevenDay: {
      users: number;
      casts: number;
      collections: number;
      views: number;
    };
    fourteenDay: {
      users: number;
      casts: number;
      collections: number;
      views: number;
    };
  };
  historicalData: Array<{
    date: string;
    users: number;
    casts: number;
    collections: number;
    views: number;
  }>;
}

export default function AdminDashboard() {
  const { user, isLoading: userLoading } = useUser();
  const [, setLocation] = useLocation();

  const { data: stats, isLoading } = useQuery<LiveStats>({
    queryKey: ['/api/admin/statistics/live'],
    queryFn: async () => {
      const response = await fetch('/api/admin/statistics/live');
      if (!response.ok) throw new Error('Failed to fetch statistics');
      return response.json();
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Redirect non-admin users
  if (!userLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent('/admin')}`);
    return null;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      change7d: stats.changes.sevenDay.users,
      change14d: stats.changes.fourteenDay.users,
    },
    {
      title: 'Total Casts',
      value: stats.totalCasts,
      icon: Cast,
      change7d: stats.changes.sevenDay.casts,
      change14d: stats.changes.fourteenDay.casts,
    },
    {
      title: 'Total Collections',
      value: stats.totalCollections,
      icon: Collection,
      change7d: stats.changes.sevenDay.collections,
      change14d: stats.changes.fourteenDay.collections,
    },
    {
      title: 'Total Views',
      value: stats.totalViews,
      icon: Eye,
      change7d: stats.changes.sevenDay.views,
      change14d: stats.changes.fourteenDay.views,
    },
    {
      title: 'Total Likes',
      value: stats.totalLikes,
      icon: ThumbsUp,
    },
    {
      title: 'Total Comments',
      value: stats.totalComments,
      icon: MessageSquare,
    },
  ];

  return (
    <div className="space-y-6 p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat) => (
          <Card key={stat.title} className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-muted-foreground">{stat.title}</h3>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="mt-2">
              <p className="text-2xl font-semibold">{stat.value.toLocaleString()}</p>
              {stat.change7d !== undefined && (
                <div className="flex items-center mt-2 space-x-2">
                  <span className="text-sm text-muted-foreground">7d:</span>
                  <span className={`text-sm ${stat.change7d > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stat.change7d > 0 ? '+' : ''}{stat.change7d}
                  </span>
                  <span className="text-sm text-muted-foreground">14d:</span>
                  <span className={`text-sm ${stat.change14d > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stat.change14d > 0 ? '+' : ''}{stat.change14d}
                  </span>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-medium mb-4">Growth Trends</h3>
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={stats.historicalData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="users" stroke="#2563eb" name="Users" />
              <Line type="monotone" dataKey="casts" stroke="#dc2626" name="Casts" />
              <Line type="monotone" dataKey="collections" stroke="#16a34a" name="Collections" />
              <Line type="monotone" dataKey="views" stroke="#9333ea" name="Views" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}