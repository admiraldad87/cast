import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/use-user";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card"; // Ensure Card component provides suitable styling
import { Button } from "@/components/ui/button";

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
        const errorText = await response.text(); // Get the error response text
        console.error("Failed to fetch statistics:", errorText); // Log it
        throw new Error(
          "Failed to fetch statistics. Check console for details.",
        ); // Throw a clearer error
      }
      return response.json();
    },
    refetchInterval: 300000, // Refresh every 5 minutes
  });

  // Handle user authentication
  if (!userLoading && (!user || !user.isAdmin)) {
    setLocation(`/login?ref=${encodeURIComponent("/admin")}`);
    return null;
  }

  // Handle loading state
  if (userLoading || statsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin h-8 w-8 border-4 border-primary rounded-full border-t-transparent" />
      </div>
    );
  }

  // Handle potential fetch errors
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

  return (
    <div className="space-y-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <h2 className="text-2xl font-bold col-span-full">Analytics Dashboard</h2>
      <Card>
        <h3 className="text-lg font-semibold">Current Users</h3>
        <p>{current.totalUsers}</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => console.log("View Details")}
        >
          View Details
        </Button>
      </Card>
      <Card>
        <h3 className="text-lg font-semibold">Total Casts</h3>
        <p>{current.totalCasts}</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => console.log("View Details")}
        >
          View Details
        </Button>
      </Card>
      <Card>
        <h3 className="text-lg font-semibold">Total Likes</h3>
        <p>{current.totalLikes}</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => console.log("View Details")}
        >
          View Details
        </Button>
      </Card>
      <Card>
        <h3 className="text-lg font-semibold">Engagement Rate</h3>
        <p>{current.engagementRate}%</p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => console.log("View Details")}
        >
          View Details
        </Button>
      </Card>
      {/* Additional cards can be added to represent other stats */}
    </div>
  );
}
