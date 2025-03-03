import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

type Achievement = {
  id: number;
  name: string;
  description: string;
  icon: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  category: 'engagement' | 'content' | 'community' | 'streak';
  requirement: {
    type: string;
    value: number;
  };
  rewardAmount: number;
  earned: boolean;
  progress: number;
  earnedAt: string | null;
  isActive: boolean;
};

export function AchievementDisplay() {
  const [activeTab, setActiveTab] = useState('all');
  const { toast } = useToast();

  const { data: achievements, isLoading, error } = useQuery<Achievement[]>({
    queryKey: ['/api/achievements'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/achievements', {
          credentials: 'include'
        });
        if (!response.ok) {
          throw new Error('Failed to fetch achievements');
        }
        const data = await response.json();
        console.log('Achievements loaded successfully:', data);
        return data;
      } catch (error) {
        console.error('Error loading achievements:', error);
        toast({
          title: 'Error loading achievements',
          description: error instanceof Error ? error.message : 'Something went wrong',
          variant: 'destructive',
        });
        throw error;
      }
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[300px]">
        <div className="animate-pulse flex flex-col space-y-4 w-full">
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="space-y-2">
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center p-4 border border-red-300 bg-red-50 rounded-md">
        <p className="text-red-700">
          There was an error loading your achievements. Please try again later.
        </p>
      </div>
    );
  }

  // Group achievements by category for easier filtering
  const groupedAchievements = achievements?.reduce((acc, achievement) => {
    if (!acc[achievement.category]) {
      acc[achievement.category] = [];
    }
    acc[achievement.category].push(achievement);
    return acc;
  }, {} as Record<string, Achievement[]>) || {};
  
  // Count earned achievements
  const earnedCount = achievements?.filter(a => a.earned).length || 0;

  // Filter achievements based on active tab
  const filteredAchievements = activeTab === 'all' 
    ? achievements || [] 
    : groupedAchievements[activeTab] || [];

  return (
    <div className="achievement-display">
      <div className="mb-4 text-center">
        <h2 className="text-2xl font-bold">Achievements</h2>
        <p className="text-muted-foreground">
          You've earned {earnedCount} out of {achievements?.length || 0} achievements
        </p>
      </div>

      <Tabs defaultValue="all" className="w-full" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-5 mb-4">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="community">Community</TabsTrigger>
          <TabsTrigger value="streak">Streaks</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAchievements.map((achievement) => (
              <AchievementCard key={achievement.id} achievement={achievement} />
            ))}
            
            {filteredAchievements.length === 0 && (
              <div className="col-span-full text-center py-10">
                <p className="text-muted-foreground">No achievements found in this category.</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AchievementCard({ achievement }: { achievement: Achievement }) {
  const tierColors = {
    bronze: 'bg-amber-800 text-white',
    silver: 'bg-slate-400 text-white',
    gold: 'bg-yellow-500 text-white',
    platinum: 'bg-slate-600 text-white',
  };

  const categoryColors = {
    engagement: 'bg-blue-100 text-blue-800',
    content: 'bg-green-100 text-green-800',
    community: 'bg-purple-100 text-purple-800',
    streak: 'bg-orange-100 text-orange-800',
  };

  // Get date earned if available
  const earnedDate = achievement.earnedAt 
    ? new Date(achievement.earnedAt).toLocaleDateString() 
    : null;

  return (
    <Card className={`
      overflow-hidden
      ${achievement.earned ? 'border-2 border-green-500 shadow-md' : 'opacity-90'}
    `}>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <Badge className={categoryColors[achievement.category]}>
              {achievement.category.charAt(0).toUpperCase() + achievement.category.slice(1)}
            </Badge>
            <Badge className={tierColors[achievement.tier]} variant="outline">
              {achievement.tier.charAt(0).toUpperCase() + achievement.tier.slice(1)}
            </Badge>
          </div>
          <div className="text-xl">
            {achievement.icon || '🏆'}
          </div>
        </div>
        <CardTitle className="text-lg mt-2">{achievement.name}</CardTitle>
        <CardDescription>{achievement.description}</CardDescription>
      </CardHeader>
      
      <CardContent className="pb-2">
        <div className="flex items-center gap-2 mb-1">
          <Progress value={achievement.progress} className="h-2" />
          <span className="text-xs whitespace-nowrap">{achievement.progress}%</span>
        </div>
        
        <div className="text-xs text-muted-foreground mt-1">
          {achievement.earned ? (
            <span className="text-green-600">
              Earned on {earnedDate} (+{achievement.rewardAmount} Bass Coins)
            </span>
          ) : (
            <span>
              Reward: {achievement.rewardAmount} Bass Coins
            </span>
          )}
        </div>
      </CardContent>
      
      <CardFooter className="pt-2 text-xs text-muted-foreground">
        {!achievement.earned && 
          <div>
            {achievement.requirement.type === 'followers' && 
              `Follow ${achievement.requirement.value} creators`}
            
            {achievement.requirement.type === 'comments' && 
              `Leave ${achievement.requirement.value} comments`}
              
            {achievement.requirement.type === 'streak' && 
              `Maintain a ${achievement.requirement.value}-day streak`}
              
            {achievement.requirement.type === 'posts' && 
              `Create ${achievement.requirement.value} casts`}
              
            {achievement.requirement.type === 'collections' && 
              `Create ${achievement.requirement.value} collections`}
              
            {achievement.requirement.type === 'balance' && 
              `Earn ${achievement.requirement.value} Bass Coins total`}
          </div>
        }
      </CardFooter>
    </Card>
  );
}