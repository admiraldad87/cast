import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Medal, Award, Star, Target, Clock, Camera, Fish, MapPin } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface Achievement {
  id: number;
  name: string;
  description: string;
  icon: string;
  category: 'trips' | 'engagement' | 'content' | 'community' | 'streak';
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  rewardAmount: number;
  isEarned: boolean;
  progress: number;
  earnedAt?: string;
}

const categoryIcons = {
  trips: MapPin,
  engagement: Target,
  content: Camera,
  community: Fish,
  streak: Clock
};

const tierColors = {
  bronze: "bg-amber-100 text-amber-800 border-amber-200",
  silver: "bg-slate-100 text-slate-800 border-slate-200", 
  gold: "bg-yellow-100 text-yellow-800 border-yellow-200",
  platinum: "bg-purple-100 text-purple-800 border-purple-200"
};

const tierIcons = {
  bronze: Medal,
  silver: Award,
  gold: Trophy,
  platinum: Star
};

export default function AchievementsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const getCurrentUser = () => {
    const token = localStorage.getItem('auth_token');
    if (!token) return null;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return { userId: payload.userId };
    } catch {
      return null;
    }
  };

  const currentUser = getCurrentUser();

  const { data: achievementsData, isLoading } = useQuery({
    queryKey: [`/api/users/${currentUser?.userId}/achievements`],
    enabled: !!currentUser?.userId,
    retry: false
  });

  const achievements: Achievement[] = achievementsData || [];

  const filteredAchievements = achievements.filter(achievement => {
    if (selectedCategory === "all") return true;
    if (selectedCategory === "earned") return achievement.isEarned;
    if (selectedCategory === "progress") return !achievement.isEarned && achievement.progress > 0;
    return achievement.category === selectedCategory;
  });

  const stats = {
    total: achievements.length,
    earned: achievements.filter(a => a.isEarned).length,
    inProgress: achievements.filter(a => !a.isEarned && a.progress > 0).length,
    totalCoins: achievements.filter(a => a.isEarned).reduce((sum, a) => sum + a.rewardAmount, 0)
  };

  if (!currentUser) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Login Required</CardTitle>
            <CardDescription>
              Please log in to view your achievements.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold mb-2">Achievements</h1>
        <p className="text-muted-foreground">
          Track your progress and unlock rewards on your fishing journey
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.earned}</div>
            <p className="text-sm text-muted-foreground">Earned</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.inProgress}</div>
            <p className="text-sm text-muted-foreground">In Progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-sm text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{stats.totalCoins}</div>
            <p className="text-sm text-muted-foreground">Bass Coins</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList className="flex flex-wrap gap-2 p-1 h-auto bg-muted">
          <TabsTrigger value="all" onClick={() => setSelectedCategory("all")}>
            All ({achievements.length})
          </TabsTrigger>
          <TabsTrigger value="earned" onClick={() => setSelectedCategory("earned")}>
            Earned ({stats.earned})
          </TabsTrigger>
          <TabsTrigger value="progress" onClick={() => setSelectedCategory("progress")}>
            In Progress ({stats.inProgress})
          </TabsTrigger>
          <TabsTrigger value="trips" onClick={() => setSelectedCategory("trips")}>
            Trip Achievements
          </TabsTrigger>
          <TabsTrigger value="engagement" onClick={() => setSelectedCategory("engagement")}>
            Engagement
          </TabsTrigger>
          <TabsTrigger value="community" onClick={() => setSelectedCategory("community")}>
            Community
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i}>
                  <CardHeader>
                    <div className="h-6 bg-gray-200 rounded animate-pulse mb-2" />
                    <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  </CardHeader>
                  <CardContent>
                    <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredAchievements.map((achievement) => {
                const CategoryIcon = categoryIcons[achievement.category];
                const TierIcon = tierIcons[achievement.tier];
                
                return (
                  <Card key={achievement.id} className={`hover:shadow-lg transition-shadow ${
                    achievement.isEarned ? 'ring-2 ring-green-200' : ''
                  }`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                            achievement.isEarned ? tierColors[achievement.tier] : 'bg-gray-200'
                          }`}>
                            {achievement.icon ? (
                              <span className="text-2xl">{achievement.icon}</span>
                            ) : (
                              <TierIcon className="w-6 h-6" />
                            )}
                          </div>
                          <div className="flex-1">
                            <CardTitle className="text-lg">{achievement.name}</CardTitle>
                            {achievement.isEarned && achievement.earnedAt && (
                              <div className="flex items-center gap-1 text-green-600 text-sm">
                                <Trophy className="w-4 h-4" />
                                Earned {formatDistanceToNow(new Date(achievement.earnedAt))} ago
                              </div>
                            )}
                          </div>
                        </div>
                        <Badge className={tierColors[achievement.tier]}>
                          {achievement.tier}
                        </Badge>
                      </div>
                      <CardDescription>{achievement.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-1">
                            <CategoryIcon className="w-4 h-4" />
                            <span className="capitalize">{achievement.category}</span>
                          </div>
                          {achievement.rewardAmount > 0 && (
                            <div className="flex items-center gap-1 text-amber-600">
                              <span>🪙</span>
                              {achievement.rewardAmount} Bass Coins
                            </div>
                          )}
                        </div>
                        {!achievement.isEarned && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm text-muted-foreground">
                              <span>Progress</span>
                              <span>{achievement.progress}%</span>
                            </div>
                            <Progress value={achievement.progress} className="w-full" />
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {!isLoading && filteredAchievements.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <CardTitle className="mb-2">No achievements found</CardTitle>
                <CardDescription>
                  {selectedCategory === "all" 
                    ? "Start your fishing journey to unlock achievements!"
                    : `No achievements found in the ${selectedCategory} category.`}
                </CardDescription>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}