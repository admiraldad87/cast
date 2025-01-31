
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Users, Film, UserCheck, Folder, CalendarDays } from "lucide-react";
import AdminLayout from "@/components/admin/layout";
import { formatDistanceToNow } from "date-fns";

export default function AdminDashboard() {
  const { data } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const response = await fetch("/api/dashboard");
      if (!response.ok) throw new Error("Failed to fetch dashboard data");
      return response.json();
    },
  });

  const stats = data?.stats || {
    totalUsers: 0,
    totalCasts: 0,
    totalCreators: 0,
    totalCollections: 0,
  };

  const recent = data?.recent || {
    users: [],
    casts: [],
    creators: [],
    collections: [],
  };

  return (
    <AdminLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
        
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatsCard
            title="Total Users"
            value={stats.totalUsers}
            icon={<Users className="h-6 w-6" />}
            color="blue"
          />
          <StatsCard
            title="Total Creators"
            value={stats.totalCreators}
            icon={<UserCheck className="h-6 w-6" />}
            color="green"
          />
          <StatsCard
            title="Total Casts"
            value={stats.totalCasts}
            icon={<Film className="h-6 w-6" />}
            color="purple"
          />
          <StatsCard
            title="Total Collections"
            value={stats.totalCollections}
            icon={<Folder className="h-6 w-6" />}
            color="orange"
          />
        </div>

        {/* Recent Activity Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <RecentCard title="Recent Users" items={recent.users} type="users" />
          <RecentCard title="Recent Creators" items={recent.creators} type="creators" />
          <RecentCard title="Recent Casts" items={recent.casts} type="casts" />
          <RecentCard title="Recent Collections" items={recent.collections} type="collections" />
        </div>
      </div>
    </AdminLayout>
  );
}

function StatsCard({ title, value, icon, color }) {
  const colorClasses = {
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600",
    purple: "bg-purple-100 text-purple-600",
    orange: "bg-orange-100 text-orange-600",
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-4">
        <div className={`p-4 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <h3 className="text-2xl font-bold">{value}</h3>
        </div>
      </div>
    </Card>
  );
}

function RecentCard({ title, items, type }) {
  return (
    <Card className="p-4">
      <h3 className="font-semibold mb-4">{title}</h3>
      <ScrollArea className="h-[200px]">
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-4">
              <div className="p-2 bg-muted rounded-full">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {type === "users" && item.username}
                  {type === "creators" && item.creator_channel_name}
                  {type === "casts" && item.title}
                  {type === "collections" && item.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </Card>
  );
}
