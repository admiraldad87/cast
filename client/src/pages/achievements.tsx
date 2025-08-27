import { useState, useEffect } from "react";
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

interface Milestone {
  id: number;
  name: string;
  description: string;
  iconUrl: string;
  category: string;
  type: string;
  targetValue: number;
  metric: string;
  bassCoinsReward: number;
  isRepeatable: boolean;
  createdAt: Date;
  userProgress: {
    id: number;
    currentValue: number;
    isCompleted: boolean;
    completedAt: Date | null;
    timesCompleted: number;
  } | null;
}

interface LeaderboardEntry {
  user: {
    id: number;
    username: string;
    avatarUrl: string;
  };
  totalAchievements: number;
  completedAchievements: number;
  totalBassCoins: number;
  lastAchievement: Date;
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

export default function Achievements() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  
  // Get current user from token
  const getCurrentUser = () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return null;
      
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

  const achievements: Achievement[] = achievementsData?.achievements || [];

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case "common": return "bg-gray-100 text-gray-800";
      case "uncommon": return "bg-green-100 text-green-800";
      case "rare": return "bg-blue-100 text-blue-800";
      case "epic": return "bg-purple-100 text-purple-800";
      case "legendary": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "fishing": return "bg-blue-100 text-blue-800";
      case "community": return "bg-green-100 text-green-800";
      case "exploration": return "bg-purple-100 text-purple-800";
      case "knowledge": return "bg-orange-100 text-orange-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getProgressPercentage = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100);
  };

  const filteredAchievements = achievements?.filter(achievement => {
    if (selectedCategory === "all") return true;
    if (selectedCategory === "completed") return achievement.userProgress?.isCompleted;
    if (selectedCategory === "in-progress") return achievement.userProgress && !achievement.userProgress.isCompleted;
    return achievement.category.name.toLowerCase() === selectedCategory;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Achievements & Milestones</h1>
          <p className="text-muted-foreground mt-2">
            Track your fishing progress and earn rewards for your accomplishments
          </p>
        </div>

        <Tabs defaultValue="achievements" className="space-y-6">
          <TabsList>
            <TabsTrigger value="achievements">Achievements</TabsTrigger>
            <TabsTrigger value="milestones">Milestones</TabsTrigger>
            <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          </TabsList>

          <TabsContent value="achievements" className="space-y-6">
            {/* Achievement Filters */}
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={selectedCategory === "all" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setSelectedCategory("all")}
              >
                All
              </Badge>
              <Badge
                variant={selectedCategory === "completed" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setSelectedCategory("completed")}
              >
                Completed
              </Badge>
              <Badge
                variant={selectedCategory === "in-progress" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setSelectedCategory("in-progress")}
              >
                In Progress
              </Badge>
              <Badge
                variant={selectedCategory === "fishing" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setSelectedCategory("fishing")}
              >
                Fishing
              </Badge>
              <Badge
                variant={selectedCategory === "community" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setSelectedCategory("community")}
              >
                Community
              </Badge>
              <Badge
                variant={selectedCategory === "exploration" ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setSelectedCategory("exploration")}
              >
                Exploration
              </Badge>
            </div>

            {/* Achievements Grid */}
            {achievementsLoading ? (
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
                {filteredAchievements?.map((achievement) => (
                  <Card key={achievement.id} className={`hover:shadow-lg transition-shadow ${
                    achievement.userProgress?.isCompleted ? 'ring-2 ring-green-200' : ''
                  }`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          {achievement.iconUrl ? (
                            <img src={achievement.iconUrl} alt="" className="w-12 h-12" />
                          ) : (
                            <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                              <Trophy className="w-6 h-6 text-muted-foreground" />
                            </div>
                          )}
                          <div className="flex-1">
                            <CardTitle className="text-lg">{achievement.name}</CardTitle>
                            {achievement.userProgress?.isCompleted && (
                              <div className="flex items-center gap-1 text-green-600 text-sm">
                                <Trophy className="w-4 h-4" />
                                Completed {formatDistanceToNow(new Date(achievement.userProgress.completedAt!))} ago
                              </div>
                            )}
                          </div>
                        </div>
                        {achievement.isSecret && !achievement.userProgress?.isCompleted && (
                          <Lock className="w-4 h-4 text-muted-foreground" />
                        )}
                      </div>
                      <CardDescription>{achievement.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <Badge className={getRarityColor(achievement.rarity)}>
                            {achievement.rarity}
                          </Badge>
                          <Badge variant="outline" className={getCategoryColor(achievement.category.name)}>
                            {achievement.category.name}
                          </Badge>
                        </div>
                        {achievement.bassCoinsReward > 0 && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Coins className="w-4 h-4" />
                            {achievement.bassCoinsReward} Bass Coins
                          </div>
                        )}
                        {achievement.userProgress && !achievement.userProgress.isCompleted && (
                          <div className="space-y-2">
                            <div className="text-sm text-muted-foreground">Progress</div>
                            <Progress value={50} className="w-full" />
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="milestones" className="space-y-6">
            {/* Milestones Grid */}
            {milestonesLoading ? (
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
                {milestones?.map((milestone) => (
                  <Card key={milestone.id} className={`hover:shadow-lg transition-shadow ${
                    milestone.userProgress?.isCompleted ? 'ring-2 ring-green-200' : ''
                  }`}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start gap-3">
                        {milestone.iconUrl ? (
                          <img src={milestone.iconUrl} alt="" className="w-12 h-12" />
                        ) : (
                          <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                            <Target className="w-6 h-6 text-muted-foreground" />
                          </div>
                        )}
                        <div className="flex-1">
                          <CardTitle className="text-lg">{milestone.name}</CardTitle>
                          {milestone.userProgress?.isCompleted && milestone.userProgress.timesCompleted > 0 && (
                            <div className="flex items-center gap-1 text-green-600 text-sm">
                              <Star className="w-4 h-4" />
                              Completed {milestone.userProgress.timesCompleted} time{milestone.userProgress.timesCompleted > 1 ? 's' : ''}
                            </div>
                          )}
                        </div>
                      </div>
                      <CardDescription>{milestone.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm">
                          <Badge className={getCategoryColor(milestone.category)}>
                            {milestone.category}
                          </Badge>
                          {milestone.isRepeatable && (
                            <Badge variant="outline">Repeatable</Badge>
                          )}
                        </div>
                        {milestone.bassCoinsReward > 0 && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Coins className="w-4 h-4" />
                            {milestone.bassCoinsReward} Bass Coins
                          </div>
                        )}
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Progress</span>
                            <span>
                              {milestone.userProgress?.currentValue || 0} / {milestone.targetValue}
                            </span>
                          </div>
                          <Progress 
                            value={getProgressPercentage(
                              milestone.userProgress?.currentValue || 0, 
                              milestone.targetValue
                            )} 
                            className="w-full" 
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="leaderboard" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Achievement Leaderboard
                </CardTitle>
                <CardDescription>
                  Top anglers by completed achievements and Bass Coins earned
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {leaderboard?.map((entry, index) => (
                    <div key={entry.user.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="text-lg font-bold text-muted-foreground">
                          #{index + 1}
                        </div>
                        <Avatar>
                          <AvatarImage src={entry.user.avatarUrl} />
                          <AvatarFallback>{entry.user.username[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-semibold">{entry.user.username}</div>
                          <div className="text-sm text-muted-foreground">
                            Last achievement: {formatDistanceToNow(new Date(entry.lastAchievement))} ago
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{entry.completedAchievements} achievements</div>
                        <div className="text-sm text-muted-foreground">
                          {entry.totalBassCoins} Bass Coins earned
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}