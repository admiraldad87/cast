
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Users, Film, UserCheck, LayoutGrid } from "lucide-react";

export default function AdminDashboard() {
  const { data: stats } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const response = await fetch("/api/dashboard");
      if (!response.ok) throw new Error("Failed to fetch dashboard data");
      return response.json();
    },
  });

  const dashboardStats = {
    totalUsers: stats?.stats?.totalUsers || 0,
    totalCasts: stats?.stats?.totalCasts || 0,
    totalCreators: stats?.stats?.totalCreators || 0,
    totalCollections: stats?.stats?.totalCollections || 0,
  };

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={dashboardStats.totalUsers}
          icon={<Users className="h-6 w-6"/>}
          color="blue"
        />
        <StatCard
          title="Total Creators"
          value={dashboardStats.totalCreators}
          icon={<UserCheck className="h-6 w-6"/>}
          color="green"
        />
        <StatCard
          title="Total Casts"
          value={dashboardStats.totalCasts}
          icon={<Film className="h-6 w-6"/>}
          color="purple"
        />
        <StatCard
          title="Collections"
          value={dashboardStats.totalCollections}
          icon={<LayoutGrid className="h-6 w-6"/>}
          color="orange"
        />
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  const colorClasses = {
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600", 
    purple: "bg-purple-100 text-purple-600",
    orange: "bg-orange-100 text-orange-600",
  };

  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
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
